import { describe, expect, it } from "vitest";
import {
  fetchAllV4Recitations,
  fetchV4SurahFiles,
  fetchV4AllSurahFiles,
  parseV4AllSurahFiles,
  fetchAllV4Reciters,
  parseV4Reciters,
  parseV4AudioFile,
  parseV4Recitations,
  parseV4SurahFiles,
  searchV4Recitations,
  formatV4Riwayah,
  formatV4Style,
  createV4PlaybackSelection,
  v4SurahFilesQuery,
} from "@/lib/mp3quran-v4";


describe("MP3Quran v4 Arabic reciter identity catalogue", () => {
  it("parses Arabic and Latin names without deriving identities from slugs", () => {
    expect(parseV4Reciters({ data: [
      { code: "mahmoud-husary", name: "محمود خليل الحصري", name_latin: "Mahmoud Khalil Al-Hussary" },
      { code: "abdulbasit-abdulsamad", name: "عبد الباسط عبد الصمد" },
      { code: "unknown-reciter", name: "   " },
      { code: "bad/code", name: "اسم غير صالح" },
      { code: "mahmoud-husary", name: "اسم مكرر" },
    ] })).toEqual([
      { code: "mahmoud-husary", name: "محمود خليل الحصري", nameLatin: "Mahmoud Khalil Al-Hussary" },
      { code: "abdulbasit-abdulsamad", name: "عبد الباسط عبد الصمد", nameLatin: null },
    ]);
  });

  it("rejects malformed envelopes and follows opaque same-origin Arabic reciter pagination", async () => {
    expect(() => parseV4Reciters({ reciters: [] })).toThrow("صيغة فهرس القراء");
    const requested: string[] = [];
    const result = await fetchAllV4Reciters(async (input, init) => {
      requested.push(input);
      expect(init?.headers).toEqual({ Accept: "application/json", "Accept-Language": "ar" });
      expect(init?.redirect).toBe("error");
      if (requested.length === 1) return {
        ok: true, status: 200,
        json: async () => ({
          data: [{ code: "mahmoud-husary", name: "محمود خليل الحصري" }],
          links: { next: "/v4/reciters?cursor=opaque%2Fpage" },
        }),
      };
      return {
        ok: true, status: 200,
        json: async () => ({
          data: [
            { code: "mahmoud-husary", name: "اسم مكرر" },
            { code: "mohamed-refaat", name: "محمد رفعت", name_latin: "Mohamed Refaat" },
          ],
          links: { next: null },
        }),
      };
    });
    expect(requested).toEqual([
      "https://api.mp3quran.net/v4/reciters?locale=ar",
      "https://api.mp3quran.net/v4/reciters?cursor=opaque%2Fpage",
    ]);
    expect(result.map((item) => item.name)).toEqual(["محمود خليل الحصري", "محمد رفعت"]);
  });

  it("passes cancellation to reciter requests and rejects external pagination", async () => {
    const controller = new AbortController();
    let receivedSignal: AbortSignal | undefined;
    await fetchAllV4Reciters(async (_input, init) => {
      receivedSignal = init?.signal ?? undefined;
      return { ok: true, status: 200, json: async () => ({ data: [], links: { next: null } }) };
    }, controller.signal);
    expect(receivedSignal).toBe(controller.signal);

    const requested: string[] = [];
    await expect(fetchAllV4Reciters(async (input) => {
      requested.push(input);
      return { ok: true, status: 200, json: async () => ({
        data: [], links: { next: "https://evil.example/steal" },
      }) };
    })).rejects.toThrow("خارج نطاق");
    expect(requested).toEqual(["https://api.mp3quran.net/v4/reciters?locale=ar"]);
  });
});

describe("MP3Quran v4 recitation metadata adapter", () => {
  it("uses permanent recitation codes and keeps different styles and riwayahs separate", () => {
    const parsed = parseV4Recitations({
      data: [
        {
          id: 113,
          code: "mahmoud-husary/r1",
          riwayahs: [{ code: "hafs_an_asim" }],
          style: "murattal",
          coverage: { complete: true, surahs: [1, 2, 3, 2, 0, 115] },
        },
        {
          id: 114,
          code: "mahmoud-husary/r2",
          riwayahs: [{ code: "hafs_an_asim" }],
          style: "mujawwad",
          coverage: { complete: false, surahs: [1, 18] },
        },
      ],
    });

    expect(parsed).toEqual([
      {
        code: "mahmoud-husary/r1",
        riwayahs: ["hafs_an_asim"],
        style: "murattal",
        complete: true,
        surahs: [1, 2, 3],
      },
      {
        code: "mahmoud-husary/r2",
        riwayahs: ["hafs_an_asim"],
        style: "mujawwad",
        complete: false,
        surahs: [1, 18],
      },
    ]);
  });

  it("rejects malformed codes and duplicate codes without merging different recitations", () => {
    const parsed = parseV4Recitations({
      data: [
        { code: "mahmoud-husary/r1", riwayahs: [], style: "murattal", coverage: { complete: true, surahs: [1] } },
        { code: "mahmoud-husary/r1", riwayahs: [], style: "mujawwad", coverage: { complete: true, surahs: [2] } },
        { code: "113", riwayahs: [], style: "murattal", coverage: { complete: true, surahs: [1] } },
        { code: "unsafe/code/shape", riwayahs: [], style: "murattal", coverage: { complete: true, surahs: [1] } },
      ],
    });
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.surahs).toEqual([1]);
  });

  it("rejects an unexpected envelope and safely ignores malformed rows", () => {
    expect(() => parseV4Recitations({ recitations: [] })).toThrow("صيغة فهرس التلاوات");
    expect(parseV4Recitations({ data: [null, {}, { code: "bad", coverage: {}, riwayahs: [] }] })).toEqual([]);
  });

  it("validates CDN origin and preserves verified size and SHA-256 metadata", () => {
    const digest = "a".repeat(64);
    expect(parseV4AudioFile({
      url: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/001.mp3",
      bytes: 935074,
      sha256: digest,
      bitrate_kbps: 132,
    }, "original")).toEqual({
      variant: "original",
      url: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/001.mp3",
      bytes: 935074,
      sha256: digest,
      bitrateKbps: 132,
    });

    expect(parseV4AudioFile({
      url: "https://evil.example/audio.mp3",
      bytes: 100,
      sha256: digest,
    }, "original")).toBeNull();
    expect(parseV4AudioFile({
      url: "http://cdn.mp3quran.net/audio.mp3",
      bytes: 100,
      sha256: digest,
    }, "original")).toBeNull();

    // The live API currently returns numbered MP3Quran media hosts.
    expect(parseV4AudioFile({
      url: "https://server13.mp3quran.net/audio/001.mp3",
      bytes: null,
      sha256: null,
      bitrate_kbps: null,
    }, "original")).toEqual({
      variant: "original",
      url: "https://server13.mp3quran.net/audio/001.mp3",
      bytes: null,
      sha256: null,
      bitrateKbps: null,
    });
    expect(parseV4AudioFile({
      url: "https://server13.mp3quran.net.evil.example/audio.mp3",
      bytes: 100,
      sha256: digest,
    }, "original")).toBeNull();
    expect(parseV4AudioFile({
      url: "https://cdn.mp3quran.net/audio.mp3?redirect=evil",
      bytes: 100,
      sha256: digest,
    }, "original")).toBeNull();
  });

  it("does not treat missing size or digest as verified download metadata", () => {
    const parsed = parseV4AudioFile({
      url: "https://cdn.mp3quran.net/audio/001.mp3",
      bytes: -1,
      sha256: "not-a-digest",
    }, "mp3_64");
    expect(parsed).toEqual({
      variant: "mp3_64",
      url: "https://cdn.mp3quran.net/audio/001.mp3",
      bytes: null,
      sha256: null,
      bitrateKbps: null,
    });
  });

  it("accepts only matching surah envelopes and known file variants", () => {
    const digest = "b".repeat(64);
    const parsed = parseV4SurahFiles({
      data: {
        surah: 1,
        files: {
          original: {
            url: "https://cdn.mp3quran.net/audio/001.mp3",
            bytes: 900,
            sha256: digest,
            bitrate_kbps: 128,
          },
          mp3_64: {
            url: "https://cdn.mp3quran.net/audio/001-64k.mp3",
            bitrate_kbps: 64,
          },
          opus_48: { url: "https://untrusted.example/001.opus" },
          unexpected: { url: "https://cdn.mp3quran.net/unknown" },
        },
      },
    }, 1);

    expect(Object.keys(parsed)).toEqual(["original", "mp3_64"]);
    expect(parsed.original?.sha256).toBe(digest);
    expect(parsed.mp3_64?.bytes).toBeNull();
    expect(parsed.opus_48).toBeUndefined();
  });

  it("rejects empty or mismatched surah file catalogues and invalid requested numbers", () => {
    expect(() => parseV4SurahFiles({ data: { surah: 1, files: {} } }, 1))
      .toThrow("أي نسخة صوتية معروفة");
    expect(() => parseV4SurahFiles({ data: { surah: 2, files: {} } }, 1))
      .toThrow("غير متطابقة");
    expect(() => parseV4SurahFiles({ data: { surah: 115, files: {} } }, 115))
      .toThrow("رقم السورة غير صحيح");
  });


  it("follows opaque same-origin pagination links unchanged and de-duplicates stable codes", async () => {
    const requested: string[] = [];
    const pages: Record<string, unknown> = {
      "https://api.mp3quran.net/v4/recitations": {
        data: [{
          code: "mahmoud-husary/r1",
          riwayahs: [{ code: "hafs_an_asim" }],
          style: "murattal",
          coverage: { complete: false, surahs: [1] },
        }],
        links: { next: "/v4/recitations?cursor=opaque%2Fnext" },
      },
      "https://api.mp3quran.net/v4/recitations?cursor=opaque%2Fnext": {
        data: [{
          code: "mahmoud-husary/r1",
          riwayahs: [{ code: "hafs_an_asim" }],
          style: "murattal",
          coverage: { complete: true, surahs: [1, 2] },
        }, {
          code: "mahmoud-husary/r2",
          riwayahs: [{ code: "warsh_an_nafi" }],
          style: "mujawwad",
          coverage: { complete: false, surahs: [1, 18] },
        }],
        links: { next: null },
      },
    };

    const result = await fetchAllV4Recitations(async (input) => {
      requested.push(input);
      const payload = pages[input];
      if (!payload) throw new Error("Unexpected request URL");
      return { ok: true, status: 200, json: async () => payload };
    });

    expect(requested).toEqual([
      "https://api.mp3quran.net/v4/recitations",
      "https://api.mp3quran.net/v4/recitations?cursor=opaque%2Fnext",
    ]);
    expect(result.map((item) => item.code)).toEqual(["mahmoud-husary/r1", "mahmoud-husary/r2"]);
  });

  it("passes query cancellation through to the active catalogue request", async () => {
    const controller = new AbortController();
    let receivedSignal: AbortSignal | undefined;
    await fetchAllV4Recitations(async (_input, init) => {
      receivedSignal = init?.signal ?? undefined;
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [], links: { next: null } }),
      };
    }, controller.signal);
    expect(receivedSignal).toBe(controller.signal);
  });

  it("rejects external pagination links before making an external request", async () => {
    const requested: string[] = [];
    await expect(fetchAllV4Recitations(async (input) => {
      requested.push(input);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [{
            code: "mahmoud-husary/r1",
            riwayahs: [],
            style: "murattal",
            coverage: { complete: false, surahs: [1] },
          }],
          links: { next: "https://evil.example/steal" },
        }),
      };
    })).rejects.toThrow("خارج نطاق");
    expect(requested).toEqual(["https://api.mp3quran.net/v4/recitations"]);
  });

  it("stops pagination loops and reports HTTP failures", async () => {
    await expect(fetchAllV4Recitations(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        data: [{
          code: "mahmoud-husary/r1",
          riwayahs: [],
          style: "murattal",
          coverage: { complete: false, surahs: [1] },
        }],
        links: { next: "https://api.mp3quran.net/v4/recitations" },
      }),
    }))).rejects.toThrow("تكرار رابط الصفحة");

    await expect(fetchAllV4Recitations(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: { code: "unavailable" } }),
    }))).rejects.toThrow("HTTP 503");
  });
});


describe("MP3Quran v4 bulk surah integrity manifest", () => {
  const digest = "d".repeat(64);
  const payload = {
    data: [
      { surah: 2, files: { original: { bytes: 2000, sha256: digest }, mp3_64: { bytes: 900, sha256: "e".repeat(64) } } },
      { surah: 1, files: { original: { bytes: 1000, sha256: "a".repeat(64) } } },
    ],
  };

  it("parses and sorts per-tier integrity metadata without accepting audio URLs as proof", () => {
    expect(parseV4AllSurahFiles(payload, [1, 2])).toEqual([
      { surah: 1, files: { original: { bytes: 1000, sha256: "a".repeat(64) } } },
      { surah: 2, files: {
        original: { bytes: 2000, sha256: digest },
        mp3_64: { bytes: 900, sha256: "e".repeat(64) },
      } },
    ]);
  });

  it("rejects malformed rows, duplicate surahs, invalid digests and coverage drift", () => {
    expect(() => parseV4AllSurahFiles({ data: {} })).toThrow("صيغة بيانات");
    expect(() => parseV4AllSurahFiles({ data: [{ surah: 115, files: {} }] })).toThrow("غير صالح");
    expect(() => parseV4AllSurahFiles({ data: [
      { surah: 1, files: { original: { bytes: 10, sha256: digest } } },
      { surah: 1, files: { original: { bytes: 10, sha256: digest } } },
    ] })).toThrow("تكرّر");
    expect(() => parseV4AllSurahFiles({ data: [
      { surah: 1, files: { original: { bytes: 0, sha256: digest } } },
    ] })).toThrow("SHA-256");
    expect(() => parseV4AllSurahFiles(payload, [1])).toThrow("لا تطابق");
    expect(() => parseV4AllSurahFiles(payload, [1, 2, 3])).toThrow("لا تطابق");
  });


  it("preserves unavailable null integrity fields without claiming they are verified", () => {
    const rows = parseV4AllSurahFiles({
      data: [{ surah: 1, files: { original: { bytes: null, sha256: null } } }],
    }, [1]);
    expect(rows).toEqual([{ surah: 1, files: { original: { bytes: null, sha256: null } } }]);
  });

  it("rejects malformed non-null integrity values while allowing unavailable fields", () => {
    expect(() => parseV4AllSurahFiles({
      data: [{ surah: 1, files: { original: { bytes: {}, sha256: null } } }],
    })).toThrow("غير صالحة");
    expect(() => parseV4AllSurahFiles({
      data: [{ surah: 1, files: { original: { bytes: null, sha256: "not-a-digest" } } }],
    })).toThrow("غير صالحة");
  });

  it("fetches only the all=true metadata route and propagates cancellation", async () => {
    const controller = new AbortController();
    let requestedUrl = "";
    let receivedInit: RequestInit | undefined;
    const rows = await fetchV4AllSurahFiles("mahmoud-husary/r1", [1, 2], async (input, init) => {
      requestedUrl = input;
      receivedInit = init;
      return { ok: true, status: 200, json: async () => payload };
    }, controller.signal);

    expect(requestedUrl).toBe("https://api.mp3quran.net/v4/recitations/mahmoud-husary/r1/surahs?all=true");
    expect(receivedInit?.headers).toEqual({ Accept: "application/json" });
    expect(receivedInit?.redirect).toBe("error");
    expect(receivedInit?.signal).toBe(controller.signal);
    expect(rows).toHaveLength(2);
  });

  it("rejects unsafe codes, invalid coverage and HTTP failures before trusting metadata", async () => {
    let requests = 0;
    const fetcher = async () => {
      requests += 1;
      return { ok: false, status: 503, json: async () => ({}) };
    };
    await expect(fetchV4AllSurahFiles("../bad", [1], fetcher)).rejects.toThrow("رمز التلاوة");
    await expect(fetchV4AllSurahFiles("mahmoud-husary/r1", [0], fetcher)).rejects.toThrow("قائمة السور");
    expect(requests).toBe(0);
    await expect(fetchV4AllSurahFiles("mahmoud-husary/r1", [1], fetcher)).rejects.toThrow("HTTP 503");
    expect(requests).toBe(1);
  });
});

describe("MP3Quran v4 per-surah metadata fetch", () => {
  it("fetches one validated recitation/surah endpoint without downloading audio", async () => {
    const controller = new AbortController();
    let requestedUrl = "";
    let receivedInit: RequestInit | undefined;
    const files = await fetchV4SurahFiles("mahmoud-husary/r1", 2, async (input, init) => {
      requestedUrl = input;
      receivedInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            surah: 2,
            files: {
              original: {
                url: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/002.mp3",
                bytes: 123456,
                sha256: "c".repeat(64),
                bitrate_kbps: 128,
              },
            },
          },
        }),
      };
    }, controller.signal);

    expect(requestedUrl).toBe("https://api.mp3quran.net/v4/recitations/mahmoud-husary/r1/surahs/2");
    expect(receivedInit?.headers).toEqual({ Accept: "application/json" });
    expect(receivedInit?.redirect).toBe("error");
    expect(receivedInit?.signal).toBe(controller.signal);
    expect(files.original?.bytes).toBe(123456);
    expect(files.original?.sha256).toBe("c".repeat(64));
  });

  it("rejects invalid codes and surah numbers before making a request", async () => {
    let requests = 0;
    const fetcher = async () => {
      requests += 1;
      return { ok: true, status: 200, json: async () => ({}) };
    };
    await expect(fetchV4SurahFiles("../external", 1, fetcher)).rejects.toThrow("رمز التلاوة");
    await expect(fetchV4SurahFiles("mahmoud-husary/r1", 115, fetcher)).rejects.toThrow("رقم السورة");
    expect(requests).toBe(0);
  });

  it("reports HTTP errors and rejects mismatched surah metadata", async () => {
    await expect(fetchV4SurahFiles("mahmoud-husary/r1", 1, async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    }))).rejects.toThrow("HTTP 503");

    await expect(fetchV4SurahFiles("mahmoud-husary/r1", 1, async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: { surah: 2, files: {} } }),
    }))).rejects.toThrow("غير متطابقة");
  });
});


describe("MP3Quran v4 prepared playback selection", () => {
  const recitation = {
    code: "mahmoud-husary/r1",
    riwayahs: ["hafs_an_asim"],
    style: "murattal" as const,
    complete: true,
    surahs: [1, 2, 114],
  };
  const reciter = {
    code: "mahmoud-husary",
    name: "محمود خليل الحصري",
    nameLatin: "Mahmoud Khalil Al-Hussary",
  };
  const audioFile = {
    variant: "original" as const,
    url: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/002.mp3",
    bytes: 123456,
    sha256: "d".repeat(64),
    bitrateKbps: 128,
  };

  it("preserves the exact v4 recitation identity and Arabic metadata", () => {
    expect(createV4PlaybackSelection(recitation, reciter, 2, audioFile)).toEqual({
      recitationCode: "mahmoud-husary/r1",
      reciterCode: "mahmoud-husary",
      reciterName: "محمود خليل الحصري",
      surah: 2,
      riwayahs: ["hafs_an_asim"],
      style: "murattal",
      audioFile,
    });
  });

  it("does not infer an unavailable reciter name", () => {
    expect(createV4PlaybackSelection(recitation, null, 2, audioFile).reciterName).toBeNull();
  });

  it("rejects mismatched reciter identity and surahs outside declared coverage", () => {
    expect(() => createV4PlaybackSelection(recitation, { ...reciter, code: "another-reciter" }, 2, audioFile))
      .toThrow("لا تطابق");
    expect(() => createV4PlaybackSelection(recitation, reciter, 3, audioFile))
      .toThrow("غير مدرجة");
  });

  it("revalidates the candidate URL instead of trusting a typed object", () => {
    expect(() => createV4PlaybackSelection(recitation, reciter, 2, {
      ...audioFile,
      url: "https://evil.example/audio.mp3",
    })).toThrow("رابط الملف الصوتي");
  });
});

describe("MP3Quran v4 Arabic catalogue labels", () => {
  it("translates recognized riwayahs and preserves unknown API codes", () => {
    expect(formatV4Riwayah("hafs_an_asim")).toBe("حفص عن عاصم");
    expect(formatV4Riwayah("warsh_an_nafi")).toBe("ورش عن نافع");
    expect(formatV4Riwayah("new_api_code")).toBe("new_api_code");
  });

  it("translates known styles and labels missing style explicitly", () => {
    expect(formatV4Style("murattal")).toBe("مرتّل");
    expect(formatV4Style("mujawwad")).toBe("مجوّد");
    expect(formatV4Style(null)).toBe("غير محدد");
  });
});

describe("MP3Quran v4 recitation search", () => {
  const recitations = [
    {
      code: "mohamed-refaat/r1",
      riwayahs: ["hafs_an_asim"],
      style: "murattal" as const,
      complete: true,
      surahs: [1, 2, 3],
    },
    {
      code: "mohamed-refaat/r2",
      riwayahs: ["warsh_an_nafi"],
      style: "mujawwad" as const,
      complete: false,
      surahs: [1, 18],
    },
  ];
  const reciters = [{
    code: "mohamed-refaat",
    name: "محمد رفعت",
    nameLatin: "Mohamed Refaat",
  }];

  it("normalizes Arabic diacritics and searches Arabic and Latin reciter names", () => {
    expect(searchV4Recitations(recitations, reciters, "مُحَمَّد رِفْعَت").map((entry) => entry.code))
      .toEqual(["mohamed-refaat/r1", "mohamed-refaat/r2"]);
    expect(searchV4Recitations(recitations, reciters, "MOHAMED REFAAT")).toHaveLength(2);
  });

  it("searches riwayah metadata without merging distinct recitation codes", () => {
    expect(searchV4Recitations(recitations, reciters, "warsh").map((entry) => entry.code))
      .toEqual(["mohamed-refaat/r2"]);
    expect(searchV4Recitations(recitations, reciters, "mujawwad").map((entry) => entry.code))
      .toEqual(["mohamed-refaat/r2"]);
    expect(searchV4Recitations(recitations, reciters, "").map((entry) => entry.code))
      .toEqual(["mohamed-refaat/r1", "mohamed-refaat/r2"]);
  });
});

describe("MP3Quran v4 per-surah query identity", () => {
  it("keys metadata by the exact recitation code and surah", () => {
    const hafs = v4SurahFilesQuery("mahmoud-husary/r1", 2);
    const mujawwad = v4SurahFilesQuery("mahmoud-husary/r2", 2);
    const nextSurah = v4SurahFilesQuery("mahmoud-husary/r1", 3);
    expect(hafs.queryKey).toEqual(["mp3quran", "v4", "recitation", "mahmoud-husary/r1", "surah", 2, "files"]);
    expect(mujawwad.queryKey).not.toEqual(hafs.queryKey);
    expect(nextSurah.queryKey).not.toEqual(hafs.queryKey);
  });
});
