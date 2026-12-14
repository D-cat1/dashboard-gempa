import json, collections, datetime

src = json.load(open("usgs-indonesia.json"))
# Kotak batas USGS juga menangkap episentrum di Filipina selatan, Timor Leste, dan Malaysia timur.
# Untuk cerita "Indonesia", event disaring: tempat berakhiran ", Indonesia" atau nama laut tanpa negara.
feats = [
    f for f in src["features"]
    if (", Indonesia" in (f["properties"]["place"] or "")) or ("," not in (f["properties"]["place"] or ""))
]
print("setelah filter:", len(feats), "dari", len(src["features"]))

years = sorted({datetime.datetime.fromtimestamp(f["properties"]["time"] / 1000).year for f in feats})

BULAN = {1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "Mei", 6: "Jun",
         7: "Jul", 8: "Agu", 9: "Sep", 10: "Okt", 11: "Nov", 12: "Des"}
NAMA_BULAN = {1: "Januari", 2: "Februari", 3: "Maret", 4: "April", 5: "Mei", 6: "Juni",
              7: "Juli", 8: "Agustus", 9: "September", 10: "Oktober", 11: "November", 12: "Desember"}

def tanggal_indo(ts):
    d = datetime.datetime.fromtimestamp(ts / 1000)
    return "%d %s %d" % (d.day, NAMA_BULAN[d.month], d.year)

def ym(f):
    d = datetime.datetime.fromtimestamp(f["properties"]["time"] / 1000)
    return d.year, d.month

def place_short(p):
    if not p:
        return "Tidak diketahui"
    p = p.split(",")[0]
    for pat in ("km N of ", "km NE of ", "km E of ", "km SE of ", "km S of ", "km SW of ", "km W of ", "km NW of "):
        if pat in p:
            return p.split(pat, 1)[1].strip()
    return p.strip()

per_month = collections.Counter()
per_region = collections.Counter()
per_year_mag = collections.OrderedDict((y, collections.Counter()) for y in years)
depth = {"Dangkal (<70 km)": 0, "Menengah (70-300 km)": 0, "Dalam (>300 km)": 0}
tsunami = 0
felt = 0
strongest = None
mags = []

for f in feats:
    pr = f["properties"]
    geo = f["geometry"]["coordinates"]
    mag = pr["mag"] or 0
    depth_km = geo[2] or 0
    mags.append(mag)
    y, m = ym(f)
    per_month[(y, m)] += 1
    per_region[place_short(pr["place"])] += 1
    band = "4.5-4.9" if mag < 5.0 else ("5.0-5.9" if mag < 6.0 else ">=6.0")
    per_year_mag[y][band] += 1
    if depth_km < 70:
        depth["Dangkal (<70 km)"] += 1
    elif depth_km <= 300:
        depth["Menengah (70-300 km)"] += 1
    else:
        depth["Dalam (>300 km)"] += 1
    if pr.get("tsunami"):
        tsunami += 1
    if pr.get("felt"):
        felt += 1
    if strongest is None or mag > strongest[0]:
        strongest = (mag, place_short(pr["place"]), tanggal_indo(pr["time"]), depth_km)

# bulan lengkap dari awal sampai akhir
first = min(per_month)
last = max(per_month)
months, counts = [], []
cur = datetime.date(first[0], first[1], 1)
end = datetime.date(last[0], last[1], 1)
while cur <= end:
    key = (cur.year, cur.month)
    months.append("%s %02d" % (BULAN[cur.month], cur.year % 100))
    counts.append(per_month.get(key, 0))
    cur = datetime.date(cur.year + (cur.month == 12), (cur.month % 12) + 1, 1)

top_regions = per_region.most_common(12)

out = {
    "meta": {
        "sumber": "USGS Earthquake Catalog (ComCat)",
        "url": "https://earthquake.usgs.gov/fdsnws/event/1/",
        "kriteria": "Magnitudo >= 4.5, wilayah Indonesia (95-141 BT, 11 LS - 6 LU), 1 Januari 2020 - 14 Desember 2026",
        "diakses": "14 Desember 2026",
        "total": len(feats),
    },
    "kpi": {
        "total": len(feats),
        "terkuatMag": strongest[0],
        "terkuatTempat": strongest[1],
        "terkuatTanggal": strongest[2],
        "terkuatKedalaman": round(strongest[3]),
        "tsunami": tsunami,
        "dirasakan": felt,
        "rataKedalaman": round(sum(f["geometry"]["coordinates"][2] for f in feats) / len(feats)),
    },
    "bulanan": {"labels": months, "values": counts},
    "wilayah": {"labels": [k for k, _ in top_regions], "values": [v for _, v in top_regions]},
    "kedalaman": {"labels": list(depth.keys()), "values": list(depth.values())},
    "tahunan": {
        "labels": [str(y) for y in years],
        "rendah": [per_year_mag[y]["4.5-4.9"] for y in years],
        "sedang": [per_year_mag[y]["5.0-5.9"] for y in years],
        "besar": [per_year_mag[y][">=6.0"] for y in years],
    },
}

with open("data.js", "w") as fh:
    fh.write("// Data: USGS Earthquake Catalog (ComCat), diakses 14 Desember 2026.\n")
    fh.write("// Kriteria: magnitudo >= 4.5, kotak batas Indonesia (95-141 BT, 11 LS - 6 LU), 2020-01-01 s.d. 2026-12-14.\n")
    fh.write("// Total %d gempa. Agregasi dilakukan offline, dashboard sepenuhnya statis.\n\n" % len(feats))
    fh.write("const DATA = %s;\n" % json.dumps(out, ensure_ascii=False, indent=2))

print("total", len(feats))
print("terkuat", strongest)
print("tsunami", tsunami, "dirasakan", felt)
print("bulan", len(months), "wilayah top", top_regions[:5])
print("kedalaman", depth)
print("tahunan", {y: dict(per_year_mag[y]) for y in years})
