import re, json, os, urllib.request, urllib.parse

APP_ID = "a2bf3582-2da9-458b-8293-69fb2ee44f5c"
SITE = "https://mohalatabani-netizen.github.io/Deen/"
html = open("index.html", encoding="utf-8").read()
YT = re.search(r'var YT_KEY="([^"]+)"', html).group(1)

def channels():
    """قنوات الموقع كما هي مكتوبة في index.html"""
    out = {}
    parts = re.split(r'(?=\{n:")', html)
    for p in parts:
        m = re.match(r'\{n:"([^"]+)"', p)
        if not m: continue
        p = p.split("\nvar ")[0].split("];")[0] if "];" in p and "subs:[" not in p else p.split("\nvar ")[0]
        ids = re.findall(r'id:"(UC[\w-]{22})"', p)
        h = re.search(r'\bh:"([^"]+)"', p)
        for key in ids or ([h.group(1)] if h else []):
            out.setdefault(key, m.group(1))
    q = re.search(r'var QR=\(?"([^"]+)"', html).group(1)
    for item in q.split(";"):
        if "|" in item:
            name, key = item.split("|")[:2]
            out.setdefault(key, name)
    return out

def get(url):
    r = urllib.request.Request(url, headers={"Referer": SITE})
    return json.load(urllib.request.urlopen(r, timeout=30))

def channel_id(key):
    if re.fullmatch(r"UC[\w-]{22}", key): return key
    base = "https://www.googleapis.com/youtube/v3/channels?part=id&key=" + YT
    for arg in ("forHandle=%40", "forUsername="):
        items = get(base + "&" + arg + urllib.parse.quote(key)).get("items")
        if items: return items[0]["id"]

def send(name, title):
    body = {"app_id": APP_ID, "target_channel": "push",
            "headings": {"en": name, "ar": name},
            "contents": {"en": title, "ar": title},
            "chrome_web_icon": SITE + "notify-icon.png", "firefox_icon": SITE + "notify-icon.png",
            "chrome_web_badge": SITE + "notify-badge.png",
            "url": SITE + "?ch=" + urllib.parse.quote(name)}
    for segment in ("Total Subscriptions", "Subscribed Users"):
        body["included_segments"] = [segment]
        req = urllib.request.Request("https://api.onesignal.com/notifications",
            data=json.dumps(body).encode(),
            headers={"Authorization": "Key " + os.environ["ONESIGNAL_KEY"],
                     "Content-Type": "application/json"})
        try:
            res = json.load(urllib.request.urlopen(req, timeout=30))
        except urllib.error.HTTPError as e:
            print("OneSignal:", e.code, e.read().decode()[:300]); continue
        print(name, res)
        if res.get("id"): return True
    return False

def main():
    try: state = json.load(open("notified.json"))
    except FileNotFoundError: state = {}
    sent = 0
    for key, name in channels().items():
        try:
            cid = channel_id(key)
            items = get("https://www.googleapis.com/youtube/v3/playlistItems?part=snippet"
                        "&maxResults=5&playlistId=UULF" + cid[2:] + "&key=" + YT)["items"]
        except Exception as e:
            print("skip", name, e); continue
        ids = [i["snippet"]["resourceId"]["videoId"] for i in items]
        seen = state.get(key)
        if seen is None:            # أول مرة: تسجيل فقط دون إرسال
            state[key] = ids; continue
        new = [i for i in items if i["snippet"]["resourceId"]["videoId"] not in seen]
        if new:
            if sent >= 5: continue  # الباقي في المرة القادمة
            if not send(name, new[0]["snippet"]["title"]): continue
            sent += 1
        state[key] = (ids + [x for x in seen if x not in ids])[:30]
    json.dump(state, open("notified.json", "w"), indent=0)

if __name__ == "__main__":
    main()
