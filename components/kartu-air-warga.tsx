import type { DataStatus } from "@/components/pakai-status";

const WARNA = { Awas: "#B3261E", Waspada: "#8A5A00", Normal: "#1B6B42" };
const BATAS = [
  { cm: 80, label: "Waspada 80 cm", warna: WARNA.Waspada },
  { cm: 105, label: "Awas 105 cm", warna: WARNA.Awas },
];

type Titik = DataStatus["grafik"];

function Tandon({ cm, status, maks }: { cm: number | null; status: DataStatus["status"] | null; maks: number }) {
  const persen = cm === null ? 0 : Math.min(100, (cm / maks) * 100);
  const label =
    cm === null
      ? "Tandon air kosong, belum ada data sensor."
      : `Tinggi air ${cm} cm. Batas Waspada 80 cm, batas Awas 105 cm.`;

  return (
    <div role="img" aria-label={label} className="relative h-64 w-56 shrink-0">
      <div className="absolute inset-y-0 left-0 w-20 overflow-hidden rounded-xl border-4 border-[#16324F] bg-[#F4F6F8]">
        <div
          className="absolute inset-x-0 bottom-0 motion-safe:transition-[height] motion-safe:duration-700"
          style={{ height: `${persen}%`, backgroundColor: status ? WARNA[status] : "#4A5F75" }}
        />
      </div>
      {BATAS.map((b) => (
        <div
          key={b.cm}
          aria-hidden="true"
          className="absolute left-0 right-0 flex translate-y-1/2 items-center"
          style={{ bottom: `${(b.cm / maks) * 100}%` }}
        >
          <div className="w-20 border-t-2 border-dashed border-[#16324F]" />
          <span className="ml-2 whitespace-nowrap text-sm font-semibold" style={{ color: b.warna }}>
            {b.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function Tren({ titik, maks }: { titik: Titik; maks: number }) {
  if (titik.length < 2) {
    return (
      <p className="mt-2 text-sm text-[#4A5F75]">
        Grafik muncul setelah sensor mengirim beberapa bacaan.
      </p>
    );
  }
  const x = (i: number) => 4 + (i * 292) / (titik.length - 1);
  const y = (cm: number) => 76 - (cm / maks) * 72;
  const nilai = titik.map((t) => t.cm);
  const terendah = Math.min(...nilai);
  const tertinggi = Math.max(...nilai);

  return (
    <>
      <svg
        viewBox="0 0 300 80"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Pergerakan tinggi air, terendah ${terendah} cm dan tertinggi ${tertinggi} cm dalam ${titik.length} bacaan terakhir.`}
        className="mt-2 h-20 w-full rounded-lg bg-[#F4F6F8]"
      >
        {BATAS.map((b) => (
          <line
            key={b.cm}
            x1="0"
            x2="300"
            y1={y(b.cm)}
            y2={y(b.cm)}
            stroke={b.warna}
            strokeWidth="1.5"
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <polyline
          points={titik.map((t, i) => `${x(i)},${y(t.cm)}`).join(" ")}
          fill="none"
          stroke="#16324F"
          strokeWidth="3"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="mt-2 text-sm text-[#4A5F75]">
        Terendah {terendah} cm, tertinggi {tertinggi} cm. Garis putus-putus menandai batas Waspada dan Awas.
      </p>
    </>
  );
}

export default function KartuAirWarga({ data }: { data: DataStatus | null }) {
  const d = data?.diperbarui ? data : null;
  const maks = Math.max(140, (d?.tinggi_air ?? 0) + 10, ...(data?.grafik.map((t) => t.cm + 10) ?? []));

  let tren = "Belum ada data sensor.";
  if (d) {
    tren =
      d.laju_kenaikan > 0
        ? `Air naik ${d.laju_kenaikan} cm per menit`
        : d.laju_kenaikan < 0
          ? `Air turun ${Math.abs(d.laju_kenaikan)} cm per menit`
          : "Air stabil";
  }

  return (
    <section aria-labelledby="air-title" className="rounded-2xl bg-white p-5">
      <h2 id="air-title" className="text-lg font-bold">Tinggi air di hulu</h2>
      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Tandon cm={d?.tinggi_air ?? null} status={d?.status ?? null} maks={maks} />
        <div className="min-w-[160px] flex-1">
          <div className="text-5xl font-extrabold">{d ? `${d.tinggi_air} cm` : "-"}</div>
          <p className="mt-2 font-semibold">{tren}</p>
          {d && (
            <p className="mt-1 text-sm text-[#4A5F75]">
              Hujan di hulu: {d.hujan_hulu ? "ya" : "tidak"}
            </p>
          )}
        </div>
      </div>
      <div className="mt-5 border-t border-[#D7E0E8] pt-4">
        <h3 className="text-sm font-semibold">
          Pergerakan {data?.grafik.length ? `${data.grafik.length} bacaan terakhir` : "air"}
        </h3>
        <Tren titik={data?.grafik ?? []} maks={maks} />
      </div>
    </section>
  );
}
