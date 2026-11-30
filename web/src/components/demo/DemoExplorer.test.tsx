import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AUTHORITY_REQUIREMENT_LINKS } from "@/data/requirements/authorityLinks";
import { demoViewModel } from "@/data/spatialIdentityDemo";
import { candidateSetsForAuthority } from "@/lib/requirements/candidateSets";
import { liveRegions } from "@/test/liveRegions";
import { TEST_SCENARIO } from "@/test/demoScenario";
import type { MapViewProps } from "../map/MapView";
import { DemoExplorer } from "./DemoExplorer";
import { resetCandidateRequirementsCache } from "./useCandidateRequirements";

// WebGL is unavailable in jsdom: replace the map with a stub that reports
// clicks through the same onSelect contract and records the demo props.
const captured = vi.hoisted(() => ({
  overlay: undefined as MapViewProps["overlay"],
  view: undefined as MapViewProps["view"],
  authorityRegions: undefined as MapViewProps["authorityRegions"],
  card: undefined as MapViewProps["card"],
  /** Where "simulate-click-at" clicks; set by a test before clicking. */
  clickAt: [0, 0] as [number, number],
}));

// Authority layers are loaded by their own hook (tested in useAuthorityRegions.test.ts);
// here it returns a fixed state so fetch calls below are only the explain box's.
const regionsState = vi.hoisted(() => ({ current: { status: "loading", data: null } as unknown }));
vi.mock("../map/useAuthorityRegions", () => ({ useAuthorityRegions: () => regionsState.current }));

vi.mock("../map/LazyMapView", () => ({
  LazyMapView: ({ onSelect, overlay, view, authorityRegions, card }: MapViewProps) => {
    captured.card = card;
    captured.overlay = overlay;
    captured.view = view;
    captured.authorityRegions = authorityRegions;
    return (
      <div>
        <div data-testid="map-card">{card?.content}</div>
        <button
          type="button"
          onClick={() => onSelect({ longitude: captured.clickAt[0], latitude: captured.clickAt[1], verification: "unverified" })}
        >
          simulate-click-at
        </button>
        <button
          type="button"
          onClick={() => onSelect({ latitude: 24.635, longitude: 46.61505, verification: "unverified" })}
        >
          simulate-click-inside-parcel
        </button>
        <button
          type="button"
          onClick={() => onSelect({ latitude: 24.7136, longitude: 46.6753, verification: "unverified" })}
        >
          simulate-click-city-centre
        </button>
        <button
          type="button"
          onClick={() => onSelect({ latitude: 24.71, longitude: 46.85, verification: "unverified" })}
        >
          simulate-click-desert
        </button>
      </div>
    );
  },
}));

// UI behaviour is tested on the TEST-ONLY legacy scenario; production data is
// currently empty (see the "production data" block at the end).
const model = demoViewModel(TEST_SCENARIO);

function renderExplorer() {
  return render(<DemoExplorer model={model} />);
}

beforeEach(() => {
  captured.overlay = undefined;
  captured.view = undefined;
  captured.authorityRegions = undefined;
  captured.card = undefined;
  regionsState.current = { status: "loading", data: null };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DemoExplorer authority layers", () => {
  it("passes the loaded authority regions to the map and lists the layers in a legend", async () => {
    const data = {
      type: "FeatureCollection",
      features: [],
      metadata: {
        storage: "postgres",
        authorities: [
          { id: "a", nameAr: "أمانة منطقة الرياض", color: "#b45309", regionCount: 2 },
          { id: "b", nameAr: "جهة بلا نطاقات", color: "#0f766e", regionCount: 0 },
        ],
      },
    };
    regionsState.current = { status: "ready", data };
    renderExplorer();
    expect(captured.authorityRegions).toBe(data);
    const toggle = screen.getByRole("button", { name: /طبقات الجهات \(1\)/ });
    await userEvent.click(toggle);
    expect(screen.getByText("أمانة منطقة الرياض")).toBeTruthy();
    expect(screen.queryByText("جهة بلا نطاقات")).toBeNull();
    expect(screen.getByText("2 نطاقات")).toBeTruthy();
  });

  it("shows no legend while the layers are loading or empty", () => {
    renderExplorer();
    expect(captured.authorityRegions).toBeNull();
    expect(screen.queryByRole("button", { name: /طبقات الجهات/ })).toBeNull();
  });
});

describe("DemoExplorer", () => {
  it("opens on the demo disclaimer, the journey hint, and the three-scope legend", () => {
    renderExplorer();
    expect(screen.getByRole("note").textContent).toContain("اصطناعية");
    expect(screen.getByText("جرّب السيناريو التوضيحي")).toBeTruthy();
    for (const scope of model.scopes) {
      expect(screen.getByText(scope.nameAr, { exact: false })).toBeTruthy();
    }
    expect(captured.overlay?.scopes).toHaveLength(6);
    expect(captured.overlay?.envelope).toBeNull();
  });

  it("treats a click outside every fixture as not covered, never as 'no regulations'", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-desert"));
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("خارج تغطية البيانات التوضيحية");
    expect(alert.textContent).toContain("لا يعني عدم وجود اشتراطات");
    expect(screen.getByText("24.710000")).toBeTruthy();
  });

  it("shows the point's spatial identity with candidate official documents", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-city-centre"));

    expect(screen.getByText("الهوية المكانية للنقطة")).toBeTruthy();
    expect(screen.getByText("24.713600")).toBeTruthy();
    // The city-centre point sits in the corridor-inspired scope and the general scope.
    expect(screen.getByTestId("point-scope-demo-scope-d")).toBeTruthy();
    expect(screen.getByTestId("point-scope-demo-scope-e")).toBeTruthy();
    expect(screen.queryByTestId("point-scope-demo-scope-a")).toBeNull();
    // Real candidate documents link to the official publisher, labelled partial.
    const corridor = screen.getByTestId("point-scope-demo-scope-d");
    expect(corridor.textContent).toContain("المحور التجاري المركزي");
    const link = within(corridor).getAllByRole("link", { name: "المصدر الرسمي ↗" })[0];
    expect(link.getAttribute("href")).toContain("rcrc.gov.sa");
    expect(within(corridor).getAllByTestId("status-partial").length).toBeGreaterThan(0);
    expect(corridor.textContent).toContain("الحد المرسوم توضيحي");
  });

  it("sends the point's coordinates with explain questions so the server re-derives scopes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: "شرح", source: "deterministic" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-city-centre"));
    await user.type(screen.getByRole("textbox", { name: "اسأل مساعد الشرح" }), "ما المستندات هنا؟");
    await user.click(screen.getByRole("button", { name: "اشرح النتائج" }));

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({
      activity: "residential",
      question: "ما المستندات هنا؟",
      location: { lat: 24.7136, lon: 46.6753 },
    });
  });

  it("shows the spatial identity card when the parcel is clicked", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    // The parcel card hangs on the map at the clicked point, not in the side panel.
    const card = within(screen.getByTestId("map-card"));
    expect(card.getByText("DEMO-P001")).toBeTruthy();
    expect(card.getByText("بطاقة القطعة التوضيحية")).toBeTruthy();
    expect(card.getByText("حي حطين (شكل توضيحي)")).toBeTruthy();
    expect(captured.card?.lngLat).toEqual([46.61505, 24.635]);
    expect(within(screen.getByRole("complementary")).queryByText("بطاقة القطعة التوضيحية")).toBeNull();
    expect(screen.getByTestId("spatial-demo-scope-a").textContent).toBe("داخل النطاق بالكامل");
    expect(screen.getByTestId("spatial-demo-scope-b").textContent).toBe("داخل النطاق بالكامل");
    expect(screen.getByTestId("spatial-demo-scope-c").textContent).toBe("تقاطع جزئي");
    expect(screen.getAllByTestId("status-demo").length).toBeGreaterThan(3);
    expect(screen.getByText(/لا توجد أولوية معتمدة/)).toBeTruthy();
    expect(captured.overlay?.parcelSelected).toBe(true);
  });

  it("lists the residential candidate clauses with no activity to choose", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    expect(screen.getByText(`الاشتراطات المرشّحة (${(5).toLocaleString("ar-SA")})`)).toBeTruthy();
    expect(screen.getByText(/ارتداد أمامي لا يقل عن 3 أمتار/)).toBeTruthy();
    expect(screen.getByText(/انطباق الاشتراط غير محسوم/)).toBeTruthy();
    // The restaurant-only clause never shows: the MVP covers residential land only.
    expect(screen.queryByText(/اختيار النشاط لا يعني السماح به/)).toBeNull();
    expect(screen.queryByText("النشاط المقترح")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("offers no 3D view at all when the model has no envelope to draw", async () => {
    const user = userEvent.setup();
    const flat = { ...model, envelope: null, parcels: model.parcels.map((parcel) => ({ ...parcel, envelope: null })) };
    render(<DemoExplorer model={{ ...flat, parcel: flat.parcels[0] }} />);
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    expect(within(screen.getByTestId("map-card")).getByText("DEMO-P001")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /ثلاثية الأبعاد/ })).toBeNull();
  });

  it("toggles the illustrative 3D envelope with a tilted camera and a massing disclaimer", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    const toggle = screen.getByRole("button", { name: /عرض الكتلة ثلاثية الأبعاد/ });
    await user.click(toggle);
    expect(captured.overlay?.envelope?.heightM).toBe(8);
    expect(captured.view?.pitch).toBe(55);
    expect(screen.getByText(/ليست نتيجة امتثال/)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /إخفاء الكتلة/ }));
    expect(captured.overlay?.envelope).toBeNull();
    expect(captured.view?.pitch).toBe(0);
  });

  it("opens the villa popup viewer and closes it with the close button and Escape", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    await user.click(screen.getByRole("button", { name: "مجسم الفيلا في نافذة تفاعلية" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("مجسم الفيلا التوضيحي — المسار الخامس");
    expect(dialog.textContent).toContain("ليس إثبات مطابقة");
    // jsdom has no WebGL, so the viewer must degrade to the Arabic fallback.
    expect((await within(dialog).findByRole("alert")).textContent).toContain("WebGL");

    await user.click(within(dialog).getByRole("button", { name: "إغلاق" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "مجسم الفيلا في نافذة تفاعلية" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the Track 5 villa only inside 3D mode and resets it when 3D closes", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    expect(screen.queryByRole("button", { name: /نموذج الفيلا/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: /عرض الكتلة ثلاثية الأبعاد/ }));
    expect(captured.overlay?.villaVisible).toBe(false);

    await user.click(screen.getByRole("button", { name: "إظهار نموذج الفيلا التوضيحي" }));
    expect(captured.overlay?.villaVisible).toBe(true);
    expect(screen.getByText(/ليس إثبات مطابقة/)).toBeTruthy();

    // Closing 3D hides and resets the villa.
    await user.click(screen.getByRole("button", { name: /إخفاء الكتلة/ }));
    expect(captured.overlay?.villaVisible).toBe(false);
    await user.click(screen.getByRole("button", { name: /عرض الكتلة ثلاثية الأبعاد/ }));
    expect(captured.overlay?.villaVisible).toBe(false);
  });

  it("flies to the parcel and to the scopes overview on demand", async () => {
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByRole("button", { name: "الانتقال إلى القطعة التوضيحية" }));
    expect(captured.view?.center).toEqual(model.views.parcel.center);
    expect(captured.view?.zoom).toBe(model.views.parcel.zoom);

    await user.click(screen.getByRole("button", { name: "عرض نطاقات المدينة" }));
    expect(captured.view?.center).toEqual(model.views.scopes.center);
  });

  it("sends explain questions to our own API route and shows the labelled answer", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: "شرح تجريبي للنتائج", source: "model" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));

    await user.type(screen.getByRole("textbox", { name: "اسأل مساعد الشرح" }), "لماذا يظهر اشتراط الوادي؟");
    await user.click(screen.getByRole("button", { name: "اشرح النتائج" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/explain");
    expect(JSON.parse(init.body)).toEqual({
      activity: "residential",
      question: "لماذا يظهر اشتراط الوادي؟",
    });
    const answer = await screen.findByTestId("explain-answer");
    expect(answer.textContent).toBe("شرح تجريبي للنتائج");
    expect(screen.getByText(/للشرح فقط/)).toBeTruthy();
  });

  it("shows the server's Arabic error when the explain API refuses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات المسموح به في هذا العرض التوضيحي. حاول لاحقًا." }), {
          status: 429,
        }),
      ),
    );
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByText("simulate-click-inside-parcel"));
    await user.type(screen.getByRole("textbox", { name: "اسأل مساعد الشرح" }), "سؤال");
    await user.click(screen.getByRole("button", { name: "اشرح النتائج" }));

    const section = screen.getByText("اسأل مساعد الشرح").closest("section")!;
    expect((await within(section).findByRole("alert")).textContent).toContain("تجاوز حد الطلبات");
  });
});

describe("DemoExplorer parcel card on the map", () => {
  it("shows no card until the parcel is clicked, and removes it on close or on a click elsewhere", async () => {
    const user = userEvent.setup();
    renderExplorer();
    expect(captured.card).toBeNull();

    await user.click(screen.getByText("simulate-click-inside-parcel"));
    await user.click(screen.getByRole("button", { name: "إغلاق بطاقة القطعة" }));
    expect(captured.card).toBeNull();
    // Closing the card keeps the parcel selected in the side panel.
    expect(captured.overlay?.parcelSelected).toBe(true);

    await user.click(screen.getByText("simulate-click-inside-parcel"));
    expect(captured.card).not.toBeNull();
    await user.click(screen.getByText("simulate-click-desert"));
    expect(captured.card).toBeNull();
  });
});

describe("DemoExplorer with the twenty neighbour parcels (production data)", () => {
  const production = demoViewModel();
  const centreOf = (ring: readonly (readonly number[])[]): [number, number] => {
    const points = ring.slice(0, -1);
    return [points.reduce((sum, [lon]) => sum + lon, 0) / points.length, points.reduce((sum, [, lat]) => sum + lat, 0) / points.length];
  };

  it("draws all 22 parcels and opens the card of whichever one is clicked", async () => {
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    expect(captured.overlay?.parcels).toHaveLength(22);
    expect(captured.overlay?.selectedParcelId).toBeNull();

    // DEMO-P005: residential, existing building of two floors.
    captured.clickAt = centreOf(production.parcels[4].ring);
    await user.click(screen.getByText("simulate-click-at"));
    let card = within(screen.getByTestId("map-card"));
    expect(card.getByText("DEMO-P005")).toBeTruthy();
    expect(card.getByText("سكني")).toBeTruthy();
    expect(card.getByText("مبنى قائم (دوران)")).toBeTruthy();
    expect(card.getByText(/قيم مخترعة للعرض/)).toBeTruthy();
    // Card header, land use and the assumed building system are each labelled demo.
    expect(card.getAllByTestId("status-demo").length).toBe(3);
    expect(captured.overlay?.selectedParcelId).toBe("DEMO-P005");
    expect(captured.card?.lngLat).toEqual(captured.clickAt);

    // DEMO-P006: no land use given, so it stays unknown; building status uncertain.
    captured.clickAt = centreOf(production.parcels[5].ring);
    await user.click(screen.getByText("simulate-click-at"));
    card = within(screen.getByTestId("map-card"));
    expect(card.getByText("DEMO-P006")).toBeTruthy();
    expect(card.getByTestId("status-unknown")).toBeTruthy();
    expect(card.getByText("غير مؤكدة")).toBeTruthy();
    expect(captured.overlay?.selectedParcelId).toBe("DEMO-P006");

    // The primary parcel: residential by an invented value since 30 Nov.
    captured.clickAt = centreOf(production.parcel.ring);
    await user.click(screen.getByText("simulate-click-at"));
    card = within(screen.getByTestId("map-card"));
    expect(card.getByText("DEMO-P001")).toBeTruthy();
    expect(card.getByText("سكني")).toBeTruthy();
    expect(card.queryByRole("note")).toBeNull();
  });

  it("tells the explanation agent which neighbour the question is about", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: "شرح", source: "deterministic" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    captured.clickAt = centreOf(production.parcels[9].ring);
    await user.click(screen.getByText("simulate-click-at"));
    await user.type(screen.getByRole("textbox", { name: "اسأل مساعد الشرح" }), "ما هذه القطعة؟");
    await user.click(screen.getByRole("button", { name: "اشرح النتائج" }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      activity: "residential",
      question: "ما هذه القطعة؟",
      parcelId: "DEMO-P010",
    });
  });
});

describe("DemoExplorer explanation agent placement", () => {
  it("offers one explanation box in every state, below the applicant's inputs when they show", async () => {
    const user = userEvent.setup();
    renderExplorer();
    const box = () => {
      const boxes = screen.getAllByRole("textbox", { name: "اسأل مساعد الشرح" });
      expect(boxes).toHaveLength(1);
      return boxes[0];
    };
    expect(box()).toBeTruthy();
    expect(screen.queryByRole("region", { name: "فحص المشروع" })).toBeNull();
    await user.click(screen.getByText("simulate-click-inside-parcel"));
    const inputs = screen.getByRole("region", { name: "فحص المشروع" });
    expect(Boolean(inputs.compareDocumentPosition(box()) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    await user.click(screen.getByText("simulate-click-city-centre"));
    expect(box()).toBeTruthy();
    expect(screen.queryByRole("region", { name: "فحص المشروع" })).toBeNull();
  });
});

describe("DemoExplorer residential-only MVP (land use on the parcel card decides)", () => {
  const production = demoViewModel();
  const centreOf = (ring: readonly (readonly number[])[]): [number, number] => {
    const points = ring.slice(0, -1);
    return [points.reduce((sum, [lon]) => sum + lon, 0) / points.length, points.reduce((sum, [, lat]) => sum + lat, 0) / points.length];
  };
  const select = async (user: ReturnType<typeof userEvent.setup>, id: string) => {
    captured.clickAt = centreOf(production.parcels.find((parcel) => parcel.id === id)!.ring);
    await user.click(screen.getByText("simulate-click-at"));
  };
  const note = "عرض الاشتراطات والمجسّم وفحص المشروع متاح حاليًا للقطع المصنّفة سكنية فقط.";
  const follows = (first: Element, second: Element) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

  it("shows requirements, then the villa model button, then the full project check for a residential parcel", async () => {
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    await select(user, "DEMO-P003");

    const panel = within(screen.getByRole("complementary"));
    const clauses = panel.getByRole("heading", { name: /^الاشتراطات المرشّحة/ });
    const villa = panel.getByRole("button", { name: "مجسم الفيلا في نافذة تفاعلية" });
    const apartment = panel.getByRole("button", { name: "عمارة تفاعلية — تغيير عدد الأدوار" });
    const check = panel.getByRole("region", { name: "فحص المشروع" });
    expect(follows(clauses, villa)).toBe(true);
    expect(follows(villa, check)).toBe(true);
    expect(follows(villa, apartment)).toBe(true);
    expect(follows(apartment, check)).toBe(true);
    // Production has no scopes, so the list is empty and says why.
    expect(panel.getByText(/لا توجد اشتراطات مرشّحة لهذه القطعة حاليًا/)).toBeTruthy();
    expect(screen.queryByText(note)).toBeNull();

    // The check runs on this parcel: its land use, its area, and an assumed system labelled as such.
    const form = within(check);
    expect(form.getByText(/DEMO-P003/)).toBeTruthy();
    expect(form.getByText(/نوع الاستخدام: سكني/)).toBeTruthy();
    expect(form.getByText(/نظام البناء T3.1 على هذه القطعة افتراض توضيحي \(DEMO\)/)).toBeTruthy();
    await user.selectOptions(form.getByLabelText("النشاط"), "villa");
    // Area and frontage come from the parcel card; nothing to type for them.
    const { approxAreaM2, frontageM } = production.parcels.find(({ id }) => id === "DEMO-P003")!;
    expect(form.getByTestId("parcel-fact-landAreaM2").textContent).toBe(`${approxAreaM2} م²`);
    expect(form.getByTestId("parcel-fact-frontageM").textContent).toBe(`${frontageM} م`);
    expect(form.queryByLabelText(/مساحة الأرض/)).toBeNull();
    expect(form.getByTestId("parcel-verdict").textContent).toContain("القطعة تستوفي");
    expect(form.getByLabelText(/عدد الأدوار الكاملة/)).toBeTruthy();
    expect(form.getByLabelText(/نسبة البناء/)).toBeTruthy();
    await user.type(form.getByLabelText(/عدد الأدوار الكاملة/), "3");
    await user.type(form.getByLabelText(/نسبة البناء/), "75");
    expect(form.getByTestId("match-ratio").textContent).toMatch(/^\d+ من \d+ · \d+٪$/);

    // The card names the assumed building system as a demo value and carries no restriction note.
    const card = within(screen.getByTestId("map-card"));
    expect(card.getByText("T3.1")).toBeTruthy();
    expect(card.queryByRole("note")).toBeNull();
  });

  it("tells the applicant when the parcel itself is below the lot minimum, apart from the design ratio", async () => {
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    // DEMO-P013: 950 m² under an assumed T3.1, whose villa type asks for 1,000 m².
    await select(user, "DEMO-P013");
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    expect(screen.getByTestId("parcel-fact-landAreaM2").textContent).toBe("950 م²");
    expect(screen.getByTestId("parcel-verdict").textContent).toContain("القطعة لا تستوفي");
    expect(screen.getByTestId("match-ratio").textContent).toBe("غير متاحة");
  });

  it("starts the check afresh for each parcel, and offers apartments where the assumed system covers them", async () => {
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    await select(user, "DEMO-P003");
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    await user.type(screen.getByLabelText(/عدد الأدوار الكاملة/), "3");

    await select(user, "DEMO-P009");
    expect((screen.getByLabelText("النشاط") as HTMLSelectElement).value).toBe("");
    expect(screen.getByText(/نظام البناء T4.1 على هذه القطعة افتراض توضيحي/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("النشاط"), "apartment");
    expect(screen.getByTestId("match-ratio")).toBeTruthy();
  });

  it.each([
    ["DEMO-P004", "commercial"],
    ["DEMO-P007", "mixed residential and commercial"],
    ["DEMO-P006", "unknown"],
  ])("hides requirements, 3D and the project check for %s (%s) and says so in its card", async (id) => {
    const user = userEvent.setup();
    render(<DemoExplorer model={production} />);
    // A residential parcel first, so the test proves the sections go away again.
    await select(user, "DEMO-P003");
    expect(screen.getByRole("region", { name: "فحص المشروع" })).toBeTruthy();

    await select(user, id);
    const card = within(screen.getByTestId("map-card"));
    expect(card.getByText(id)).toBeTruthy();
    expect(card.getByRole("note").textContent).toBe(note);
    const panel = within(screen.getByRole("complementary"));
    expect(panel.queryByRole("heading", { name: /^الاشتراطات المرشّحة/ })).toBeNull();
    expect(panel.queryByRole("button", { name: "مجسم الفيلا في نافذة تفاعلية" })).toBeNull();
    expect(panel.queryByRole("button", { name: "عمارة تفاعلية — تغيير عدد الأدوار" })).toBeNull();
    expect(panel.queryByRole("button", { name: /ثلاثية الأبعاد/ })).toBeNull();
    expect(panel.queryByRole("region", { name: "فحص المشروع" })).toBeNull();
    expect(panel.queryByLabelText("النشاط")).toBeNull();
    expect(panel.queryByRole("region", { name: "بيانات القطعة" })).toBeNull();
    // The panel repeats the message, so closing the card does not leave it unexplained.
    expect(panel.getByText(note)).toBeTruthy();
    expect(captured.overlay?.envelope).toBeNull();
  });

  it("draws no 3D envelope for a non-residential parcel even when 3D was left on", async () => {
    const user = userEvent.setup();
    // Legacy scenario (it has an envelope) plus a commercial neighbour beside its parcel.
    const [primary] = model.parcels;
    const shifted = primary.ring.map(([lon, lat]) => [lon + 0.01, lat]);
    const commercial = {
      ...primary,
      id: "DEMO-P002",
      ring: shifted,
      geometry: { type: "Polygon" as const, coordinates: [shifted] },
      landUse: { valueAr: "تجاري", status: "demo" as const },
      residential: false,
      facts: null,
    };
    render(<DemoExplorer model={{ ...model, parcels: [primary, commercial] } as typeof model} />);
    await user.click(screen.getByText("simulate-click-inside-parcel"));
    await user.click(screen.getByRole("button", { name: /عرض الكتلة ثلاثية الأبعاد/ }));
    expect(captured.overlay?.envelope).not.toBeNull();

    captured.clickAt = centreOf(shifted);
    await user.click(screen.getByText("simulate-click-at"));
    expect(within(screen.getByTestId("map-card")).getByText("DEMO-P002")).toBeTruthy();
    expect(captured.overlay?.envelope).toBeNull();
    expect(captured.overlay?.villaVisible).toBe(false);
  });

  it("no longer links to the removed Irqah page", () => {
    render(<DemoExplorer model={production} />);
    expect(screen.queryByRole("link", { name: /عرقة/ })).toBeNull();
    expect(document.querySelector('a[href="/irqah"]')).toBeNull();
  });
});

describe("DemoExplorer on production data (scopes removed 28 Nov)", () => {
  it("says plainly that no scopes are on the map, offers no scope overview and no 3D", async () => {
    const user = userEvent.setup();
    render(<DemoExplorer model={demoViewModel()} />);
    expect(screen.getByText("لا توجد نطاقات على الخريطة حاليًا")).toBeTruthy();
    expect(screen.queryByText("عرض نطاقات المدينة")).toBeNull();
    expect(captured.overlay?.scopes).toEqual([]);
    await user.click(screen.getByText("simulate-click-city-centre"));
    expect(screen.getByRole("alert").textContent).toContain("لا يعني عدم وجود اشتراطات");
    await user.click(screen.getByText("simulate-click-inside-parcel"));
    expect(screen.queryByRole("button", { name: /عرض الكتلة ثلاثية الأبعاد/ })).toBeNull();
  });
});

describe("DemoExplorer with authority regions on the map: candidates and the two ratios", () => {
  const production = demoViewModel();
  const [SB, RCRC] = AUTHORITY_REQUIREMENT_LINKS;
  const centreOf = (ring: readonly (readonly number[])[]): [number, number] => {
    const points = ring.slice(0, -1);
    return [points.reduce((sum, [lon]) => sum + lon, 0) / points.length, points.reduce((sum, [, lat]) => sum + lat, 0) / points.length];
  };
  const open = async (user: ReturnType<typeof userEvent.setup>, id: string) => {
    regionsState.current = { status: "ready", data: { ...liveRegions, metadata: { storage: "postgres", authorities: [] } }, retry: () => {} };
    resetCandidateRequirementsCache();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (!String(url).startsWith("/api/candidate-requirements")) return new Response("{}", { status: 404 });
      const ids = new URL(String(url), "http://x").searchParams.getAll("authorityId");
      return new Response(JSON.stringify({ authorities: ids.map((authorityId) => ({ authorityId, ...candidateSetsForAuthority(authorityId)! })) }), { status: 200 });
    }));
    render(<DemoExplorer model={production} />);
    captured.clickAt = centreOf(production.parcels.find((parcel) => parcel.id === id)!.ring);
    await user.click(screen.getByText("simulate-click-at"));
  };
  const ratio = (id: string) => screen.getByTestId(id).textContent;
  afterEach(() => {
    regionsState.current = { status: "loading", data: null };
  });

  it("Royal Commission region only: its sets under its name, and both ratios with their counts", async () => {
    const user = userEvent.setup();
    await open(user, "DEMO-P017");
    const authority = await screen.findByTestId(`candidate-authority-${RCRC.authorityId}`);
    expect(within(authority).getByText("الهيئة الملكية لمدينة الرياض")).toBeTruthy();
    expect(screen.queryByTestId(`candidate-authority-${SB.authorityId}`)).toBeNull();
    expect(within(authority).getByTestId("candidate-set-RQ-015")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^الاشتراطات المرشّحة \(٩٦٢\)/ })).toBeTruthy();

    // Before an activity is chosen nothing is proven applicable.
    expect(ratio("applicability-ratio")).toBe("0 من 962 · 0٪");
    expect(ratio("match-ratio")).toBe("النسبة غير متاحة");

    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    await user.type(screen.getByLabelText(/عدد الأدوار الكاملة/), "2");
    await user.type(screen.getByLabelText(/نسبة البناء/), "75");
    expect(ratio("match-ratio")).toBe("1 من 2 · 50٪");
    expect(ratio("applicability-ratio")).toMatch(/^\d+ من 962 · \d+٪$/);
    const counts = screen.getByTestId("applicability-counts").textContent!;
    expect(counts).toMatch(/منطبق: \d+ · غير منطبق: \d+ · لم يُحسم انطباقه: 136/);
    expect(screen.getByText(/حدود النطاقات تقريبية مرسومة يدوياً/)).toBeTruthy();
    // Each record sits under its authority and set, with its status.
    await user.click(within(screen.getByTestId("assessed-set-RQ-015")).getByText(/الدليل التطبيقي للمقطع السكني/));
    const coverage = within(screen.getByTestId("candidate-item-T31-COV-SMALL"));
    expect(coverage.getByText("منطبق")).toBeTruthy();
    expect(coverage.getByText("غير مطابق")).toBeTruthy();
    expect(within(screen.getByTestId("candidate-item-T31-COV-LARGE")).getByText("غير منطبق")).toBeTruthy();
  });

  it("Sports Boulevard region only: the foundation's sets, no machine-checked items, no project inputs", async () => {
    const user = userEvent.setup();
    await open(user, "DEMO-P003");
    expect(await screen.findByTestId(`candidate-authority-${SB.authorityId}`)).toBeTruthy();
    expect(screen.queryByTestId(`candidate-authority-${RCRC.authorityId}`)).toBeNull();
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    expect(screen.getByTestId("no-prepared-checks")).toBeTruthy();
    expect(screen.queryByLabelText(/نسبة البناء/)).toBeNull();
    expect(ratio("applicability-ratio")).toMatch(/^\d+ من 835 · \d+٪$/);
    expect(ratio("match-ratio")).toBe("النسبة غير متاحة");
  });

  it("both regions: both authorities listed, each with its own sets", async () => {
    const user = userEvent.setup();
    await open(user, "DEMO-P001");
    expect(await screen.findByTestId(`candidate-authority-${SB.authorityId}`)).toBeTruthy();
    expect(screen.getByTestId(`candidate-authority-${RCRC.authorityId}`)).toBeTruthy();
    expect(within(screen.getByTestId(`candidate-authority-${SB.authorityId}`)).queryByTestId("candidate-set-RQ-015")).toBeNull();
    expect(ratio("applicability-ratio")).toBe("0 من 1797 · 0٪");
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    expect(screen.getByTestId(`assessed-authority-${SB.authorityId}`)).toBeTruthy();
    expect(screen.getByTestId(`assessed-authority-${RCRC.authorityId}`)).toBeTruthy();
    expect(screen.getByLabelText(/نسبة البناء/)).toBeTruthy();
  });

  it("outside both regions: no candidates and both ratios unavailable", async () => {
    const user = userEvent.setup();
    await open(user, "DEMO-P022");
    expect(screen.getByTestId("candidates-outside")).toBeTruthy();
    expect(ratio("applicability-ratio")).toBe("النسبة غير متاحة");
    expect(ratio("match-ratio")).toBe("النسبة غير متاحة");
    await user.selectOptions(screen.getByLabelText("النشاط"), "villa");
    expect(screen.queryByLabelText(/نسبة البناء/)).toBeNull();
    expect(ratio("applicability-ratio")).toBe("النسبة غير متاحة");
  });
});
