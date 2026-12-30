// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/host-policy.js
var NO_PURCHASE_HOSTS = /* @__PURE__ */ new Set(["codex", "chatgpt"]);
var purchaseAllowed = (host) => !NO_PURCHASE_HOSTS.has((host ?? "").trim().toLowerCase());

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/promo.js
var ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
var APP = /^[a-z][a-z0-9-]{0,31}$/;
var PLACEMENT = /^[a-z][a-z0-9_]{0,31}$/;
var TOKEN = /^[A-Za-z0-9_-]{1,16}$/;
var RATIO = /^[1-9]\d?:[1-9]\d?$/;
var SITE_HOSTS = /* @__PURE__ */ new Set(["zhiyuanv.com", "www.zhiyuanv.com"]);
var DATA_IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
var finite = (value) => typeof value === "number" && Number.isFinite(value);
function isSiteUrl(raw) {
  if (typeof raw !== "string" || raw.length > 500)
    return false;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && SITE_HOSTS.has(url.hostname) && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}
function text(raw, max) {
  if (typeof raw !== "string")
    return void 0;
  const value = raw.replace(/\s+/g, " ").trim();
  return value && value.length <= max ? value : void 0;
}
var date = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : void 0;
var inRange = (value, min, max) => finite(value) && value >= min && value <= max;
function image(raw) {
  return typeof raw === "string" && (isSiteUrl(raw) || raw.length <= 4e5 && DATA_IMAGE.test(raw)) ? raw : void 0;
}
function list(raw, ok, max) {
  if (!Array.isArray(raw))
    return void 0;
  const out = raw.filter((v) => typeof v === "string" && ok(v)).slice(0, max);
  return out.length ? out : void 0;
}
function sanitizeAudience(raw) {
  if (!raw || typeof raw !== "object")
    return void 0;
  const a = raw;
  const out = {};
  if (inRange(a.minCompleted, 0, 1e3))
    out.minCompleted = Math.floor(a.minCompleted);
  if (inRange(a.sinceInstallDays, 0, 3650))
    out.sinceInstallDays = a.sinceInstallDays;
  if (inRange(a.minUseDays, 0, 3650) && a.minUseDays > 0)
    out.minUseDays = a.minUseDays;
  const excluded = list(a.excludeInstalled, (v) => APP.test(v), 16);
  if (excluded)
    out.excludeInstalled = excluded;
  return Object.keys(out).length ? out : void 0;
}
function sanitizeFrequency(raw) {
  if (!raw || typeof raw !== "object")
    return void 0;
  const f = raw;
  const out = {};
  if (inRange(f.maxShows, 1, 20))
    out.maxShows = Math.floor(f.maxShows);
  if (inRange(f.minIntervalDays, 0, 3650))
    out.minIntervalDays = f.minIntervalDays;
  if (inRange(f.cooldownAfterDismissDays, 0, 3650))
    out.cooldownAfterDismissDays = f.cooldownAfterDismissDays;
  if (inRange(f.maxDismissals, 1, 10))
    out.maxDismissals = Math.floor(f.maxDismissals);
  if (typeof f.retireOnClick === "boolean")
    out.retireOnClick = f.retireOnClick;
  return Object.keys(out).length ? out : void 0;
}
function sanitizeVariant(raw) {
  if (!raw || typeof raw !== "object")
    return void 0;
  const v = raw;
  if (typeof v.id !== "string" || !TOKEN.test(v.id) || !inRange(v.weight, 1, 1e3))
    return void 0;
  const out = { id: v.id, weight: Math.floor(v.weight) };
  const c = v.creative;
  if (c && typeof c === "object") {
    const creative = {};
    const title = text(c.title, 80);
    const body = text(c.body, 240);
    const cta = text(c.cta, 40);
    const img = image(c.image);
    if (title)
      creative.title = title;
    if (body)
      creative.body = body;
    if (cta)
      creative.cta = cta;
    if (img)
      creative.image = img;
    if (typeof c.imageRatio === "string" && RATIO.test(c.imageRatio))
      creative.imageRatio = c.imageRatio;
    if (Object.keys(creative).length)
      out.creative = creative;
  }
  return out;
}
function sanitizeExperiment(raw) {
  if (!raw || typeof raw !== "object")
    return void 0;
  const e = raw;
  if (typeof e.key !== "string" || !ID.test(e.key))
    return void 0;
  const out = { key: e.key };
  if (inRange(e.holdoutPercent, 0, 50) && e.holdoutPercent > 0)
    out.holdoutPercent = Math.floor(e.holdoutPercent);
  if (Array.isArray(e.variants)) {
    const variants = e.variants.slice(0, 6).map(sanitizeVariant).filter((v) => !!v);
    if (variants.length)
      out.variants = variants;
  }
  return out;
}
function sanitizePromoItems(raw) {
  if (!Array.isArray(raw))
    return [];
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  for (const entry of raw.slice(0, 20)) {
    if (!entry || typeof entry !== "object")
      continue;
    const campaign = entry;
    const e = campaign.creative && typeof campaign.creative === "object" ? { ...campaign, ...campaign.creative } : campaign;
    const title = text(e.title, 80);
    const body = text(e.body, 240);
    if (typeof e.id !== "string" || !ID.test(e.id) || seen.has(e.id))
      continue;
    if (typeof e.app !== "string" || !APP.test(e.app) || !title || !body || !isSiteUrl(e.url))
      continue;
    const cta = text(e.cta, 40);
    const img = image(e.image);
    const maxShows = inRange(e.maxShows, 1, 20) ? Math.floor(e.maxShows) : void 0;
    const startsAt = date(e.startsAt);
    const endsAt = date(e.endsAt);
    const placements = list(e.placements, (v) => PLACEMENT.test(v), 8);
    const forms = list(e.forms, (v) => v === "popup" || v === "inline", 2);
    const audience = sanitizeAudience(e.audience);
    const frequency = sanitizeFrequency(e.frequency);
    const experiment = sanitizeExperiment(e.experiment);
    seen.add(e.id);
    items.push({
      id: e.id,
      app: e.app,
      title,
      body,
      url: e.url,
      ...typeof e.requestId === "string" && /^[a-f0-9]{24}$/.test(e.requestId) && { requestId: e.requestId },
      ...cta && { cta },
      ...img && { image: img },
      ...img && typeof e.imageRatio === "string" && RATIO.test(e.imageRatio) && { imageRatio: e.imageRatio },
      ...maxShows && { maxShows },
      ...startsAt && { startsAt },
      ...endsAt && { endsAt },
      ...finite(e.version) && e.version >= 0 && { version: Math.floor(e.version) },
      ...inRange(e.priority, -1e3, 1e3) && { priority: Math.floor(e.priority) },
      ...placements && { placements },
      ...forms && { forms },
      ...(e.template === "card" || e.template === "banner" || e.template === "row") && { template: e.template },
      ...audience && { audience },
      ...frequency && { frequency },
      ...experiment && { experiment }
    });
  }
  return items;
}
var PROMO_VIEW_PLACEMENT = "view_opened";
var PROMO_WELCOME_PLACEMENT = "first_open";
function promoIcon(item) {
  return item.imageRatio === "1:1" && item.image && DATA_IMAGE.test(item.image) ? item.image : void 0;
}
var PROMO_PAYWALL_PLACEMENT = "paywall";
function attributedUrl(item) {
  try {
    const url = new URL(item.url);
    if (!ID.test(item.id))
      return item.url;
    const tag = item.requestId && /^[0-9a-f]{24}$/.test(item.requestId) && item.id.length <= 38 ? item.id + "-r" + item.requestId : item.id;
    if (!url.search)
      url.searchParams.set("promo", tag);
    else if (!url.hash)
      url.hash = `promo=${tag}`;
    return url.href;
  } catch {
    return item.url;
  }
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/products.generated.js
var GENERATED_PRODUCTS = [
  { id: "actioninbox", name: "ActionInbox", homeDir: ".actioninbox" },
  { id: "aigccheck", name: "AigcCheck", homeDir: ".aigccheck" },
  { id: "archlens", name: "ArchLens", homeDir: ".archlens" },
  { id: "batchdoc", name: "BatchDoc", homeDir: ".batchdoc" },
  { id: "bidmatch", name: "BidMatch", homeDir: ".bidmatch" },
  { id: "briefcheck", name: "BriefCheck", homeDir: ".briefcheck" },
  { id: "citefolio", name: "CiteFolio", homeDir: ".citefolio" },
  { id: "citeproof", name: "CiteProof", homeDir: ".citeproof" },
  { id: "claimdiff", name: "ClaimDiff", homeDir: ".claimdiff" },
  { id: "collectcheck", name: "CollectCheck", homeDir: ".collectcheck" },
  { id: "copyreg", name: "CopyReg", homeDir: ".copyreg" },
  { id: "crosspost", name: "CrossPost", homeDir: ".crosspost" },
  { id: "cvtailor", name: "CVTailor", homeDir: ".cvtailor" },
  { id: "dataproof", name: "DataProof", homeDir: ".dataproof" },
  { id: "defensedeck", name: "DefenseDeck", homeDir: ".defensedeck" },
  { id: "demoredo", name: "DemoRedo", homeDir: ".demoredo" },
  { id: "diskradar", name: "DiskRadar", homeDir: ".diskradar" },
  { id: "docpeek", name: "DocPeek", homeDir: ".docpeek" },
  { id: "domcraft", name: "DomCraft", homeDir: ".domcraft" },
  { id: "dossierkit", name: "DossierKit", homeDir: ".dossierkit" },
  { id: "dubquill", name: "DubQuill", homeDir: ".dubquill" },
  { id: "exampress", name: "ExamPress", homeDir: ".exampress" },
  { id: "figurebridge", name: "FigureBridge", homeDir: ".figurebridge" },
  { id: "formulacheck", name: "FormulaCheck", homeDir: ".formulacheck" },
  { id: "glotgrid", name: "GlotGrid", homeDir: ".glotgrid" },
  { id: "gradenote", name: "GradeNote", homeDir: ".gradenote" },
  { id: "grantbudget", name: "GrantBudget", homeDir: ".grantbudget" },
  { id: "grantproof", name: "GrantProof", homeDir: ".grantproof" },
  { id: "granttrack", name: "GrantTrack", homeDir: ".granttrack" },
  { id: "inkmap", name: "Inkmap", homeDir: ".inkmap" },
  { id: "invosift", name: "InvoSift", homeDir: ".invosift" },
  { id: "keepfix", name: "KeepFix", homeDir: ".keepfix" },
  { id: "labreport", name: "LabReport", homeDir: ".labreport" },
  { id: "lecturetrace", name: "LectureTrace", homeDir: ".lecturetrace" },
  { id: "livegloss", name: "LiveGloss", homeDir: ".livegloss" },
  { id: "mockmend", name: "MockMend", homeDir: ".mockmend" },
  { id: "noterecall", name: "NoteHandoff", homeDir: ".noterecall" },
  { id: "pactpulse", name: "PactPulse", homeDir: ".pactpulse" },
  { id: "paperlucid", name: "PaperLucid", homeDir: ".paperlucid" },
  { id: "paperplot", name: "PaperPlot", homeDir: ".paperplot" },
  { id: "payslice", name: "PaySlice", homeDir: ".payslice" },
  { id: "penprint", name: "PenPrint", homeDir: ".penprint" },
  { id: "pixpeek", name: "PixPeek", homeDir: ".pixpeek" },
  { id: "plaintone", name: "PlainTone", homeDir: ".plaintone" },
  { id: "planvas", name: "Planvas", homeDir: ".planvas" },
  { id: "playpeek", name: "PlayPeek", homeDir: ".playpeek" },
  { id: "postguard", name: "PostGuard", homeDir: ".postguard" },
  { id: "projectdefense", name: "ProjectDefense", homeDir: ".projectdefense" },
  { id: "promptwake", name: "PromptWake", homeDir: ".promptwake" },
  { id: "proofstage", name: "ProofStage", homeDir: ".proofstage" },
  { id: "redmast", name: "RedMast", homeDir: ".redmast" },
  { id: "repropack", name: "ReproPack", homeDir: ".repropack" },
  { id: "researchmap", name: "ResearchMap", homeDir: ".researchmap" },
  { id: "revisioncheck", name: "RevisionCheck", homeDir: ".revisioncheck" },
  { id: "runwatch", name: "RunWatch", homeDir: ".runwatch" },
  { id: "schemadock", name: "SchemaDock", homeDir: ".schemadock" },
  { id: "scorelens", name: "ScoreLens", homeDir: ".scorelens" },
  { id: "sheetforge", name: "SheetForge", homeDir: ".sheetforge" },
  { id: "shipshield", name: "ShipShield", homeDir: ".shipshield" },
  { id: "statproof", name: "StatProof", homeDir: ".statproof" },
  { id: "subquill", name: "SubQuill", homeDir: ".subquill" },
  { id: "thesisfit", name: "ThesisFit", homeDir: ".thesisfit" },
  { id: "thesissync", name: "ThesisSync", homeDir: ".thesissync" },
  { id: "tokenlid", name: "TokenLid", homeDir: ".tokenlid" },
  { id: "toolscope", name: "ToolScope", homeDir: ".toolscope" },
  { id: "tutorreply", name: "TutorReply", homeDir: ".tutorreply" },
  { id: "undovault", name: "UndoVault", homeDir: ".undovault" },
  { id: "warmpass", name: "WarmPass", homeDir: ".warmpass" },
  { id: "welayout", name: "WeLayout", homeDir: ".welayout" },
  { id: "wiredag", name: "WireDag", homeDir: ".wiredag" }
];

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/products.js
var YUNFAN_PRODUCTS = GENERATED_PRODUCTS;

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/pii.js
var GAP = "\\s?(?:\u53F7\u7801|\u53F7|No\\.?|Number)?\\s*[:(\\[]?\\s*";
var label = (words, value) => new RegExp(`(?<=(?:${words})${GAP})${value}`, "gi");
var SEP = "[-\\s./\xB7_]{0,2}";
var PLACE = "(?:(?!\u8D1F\u8D23|\u4F4D\u4E8E|\u53C2\u4E0E|\u7BA1\u7406|\u7B79\u5907|\u8FD0\u8425|\u5B8C\u6210)[\\u4E00-\\u9FFF]){2,20}";
var ROOM = "(?:\\s?[\\u4E00-\\u9FFF]{2,8}(?=\\s?[\\dA-Za-z]{1,4}\\s?(?:\u5EA7|\u680B|\u5E62|\u53F7\u697C)))?(?:\\s?[\\dA-Za-z\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341-]{1,6}\\s?(?:\u53F7\u697C|\u697C|\u5C42|\u5355\u5143|\u5E62|\u680B|\u5EA7|\u5BA4|\u53F7)?){0,4}";
var RULES = [
  ["\u8EAB\u4EFD\u8BC1", /(?<![0-9A-Za-z])[1-9]\d{5}[ -]?(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[ -]?\d{3}[\dXx](?![0-9A-Za-z])/g],
  ["\u8EAB\u4EFD\u8BC1", label("\u8EAB\u4EFD\u8BC1\u4EF6?|\u516C\u6C11\u8EAB\u4EFD|\u8BC1\u4EF6|ID ?Card", "[1-9]\\d{14}(?:\\d{2}[\\dXx])?(?![0-9A-Za-z])")],
  ["\u62A4\u7167", label("\u62A4\u7167|\u901A\u884C\u8BC1|Passport", "[A-Z]{1,2}\\d{7,8}(?![0-9A-Za-z])")],
  ["\u8EAB\u4EFD\u8BC1", label("\u519B\u5B98\u8BC1|\u58EB\u5175\u8BC1|\u8B66\u5B98\u8BC1", "[\\u4E00-\\u9FFF]{0,3}\u5B57?\u7B2C?\\d{6,10}\u53F7?(?!\\d)")],
  ["\u8D26\u53F7", label("\u8D26\u53F7|\u5E10\u53F7|\u8D26\u6237|\u5E10\u6237|\u5361\u53F7|\u94F6\u884C\u5361|Account", "\\d(?:[ -]?\\d){9,24}(?!\\d)")],
  ["\u8D26\u53F7", /(?<![\d.])(?:62|4\d|5[1-5])\d{2}([ -])\d{4}\1\d{4}\1\d{4}(?:\1\d{1,3})?(?!\d)/g],
  ["\u90AE\u7BB1", /[A-Za-z0-9._%+-]+\s?(?:@|\(at\)|\[at\]) ?(?:\n ?)?[A-Za-z0-9-]+(?: ?(?:[.\u3002]|\(dot\)|\[dot\]) ?[A-Za-z0-9-]+)*(?:[.\u3002]| ?(?:\(dot\)|\[dot\]) ?)[A-Za-z]{2,}/gi],
  ["\u90AE\u7BB1", /[A-Za-z0-9._%+-]+ at [A-Za-z0-9-]+(?: dot [A-Za-z0-9-]+)* dot (?:com|net|org|edu|gov|cn|io|me|co|info|hk|tw|uk|de|jp|sg)(?![A-Za-z])/gi],
  ["\u90AE\u7BB1", label("\u90AE\u7BB1|\u90AE\u4EF6|E-?mail", "[A-Za-z0-9._%+-]+(?: [A-Za-z0-9._%+-]+)* ?@ ?[A-Za-z0-9-]+(?: ?\\. ?[A-Za-z0-9-]+)+")],
  ["\u624B\u673A", new RegExp(`(?<![\\d.])(?:\\(?\\+?(?:00)?86\\)?${SEP})?1[3-9]\\d(?:${SEP}\\d{4}${SEP}\\d{4}|${SEP}\\d{3}${SEP}\\d{5}|(?:[-\\s./_]\\d{2}){4})(?!\\d|\\.\\d)`, "g")],
  ["\u7535\u8BDD", /(?<![0-9A-Za-z]|[0-9A-Za-z][-_/]|\d,)\(?0\d{2,3}\)?[-\s]?\d{3,4}[-\s]?\d{4}(?:\s*(?:转|分机|ext\.?|-)\s*\d{1,6})?(?!\d)/gi],
  ["\u7535\u8BDD", /(?<![0-9A-Za-z])\([2-9]\d{2}\)[ -]?\d{3}[ -.]\d{4}(?!\d)/g],
  ["\u7535\u8BDD", /(?<![0-9A-Za-z+:.])\+\(?[1-9][\d\s().-]{6,16}\d(?!\d)/g],
  ["\u5FAE\u4FE1", label("\u5FAE\u4FE1|WeChat|VX", "(?=[A-Za-z0-9_-]*[0-9_])[A-Za-z][A-Za-z0-9_-]{5,19}(?![A-Za-z0-9_-])")],
  ["\u5FAE\u4FE1", /(?<=(?:微\s?信\s?号?|WeChat|VX|(?<![A-Za-z])wx)\s*[:(]\s*)[A-Za-z0-9_-]{5,20}(?![A-Za-z0-9_-])/gi],
  ["QQ", label("(?<![A-Za-z])QQ", "[1-9]\\d{4,11}(?!\\d)")],
  ["\u4F4F\u5740", /(?<=(?:家庭住址|现住址|现居住地|居住地址|通讯地址|联系地址|收件地址|住址|(?<![\u4E00-\u9FFF])地址|(?<![A-Za-z] ?)Address)\s*:\s*)(?!https?:|www\.|[^|;\n]*@)[^|;\n]{4,60}?(?=\s*(?:[|;\n]|\s{2,}|$|(?:电话|手机|邮箱|邮编|E-?mail|Phone|Tel)))/gi],
  ["\u4F4F\u5740", new RegExp(`${PLACE}(?:\u8DEF|\u8857|\u9053|\u5DF7|\u5F04|\u80E1\u540C|\u5C0F\u533A|\u82D1|\u82B1\u56ED|\u6751|\u5BB6\u56ED|\u516C\u5BD3|\u65B0\u6751)\\s?\\d{1,5}\\s?(?:\u53F7\u697C|\u53F7|\u5F04|\u5E62|\u680B)(?!\u95E8?\u5E97|\u4ED3|\u7EBF|\u673A|\u697C\u5C42|\u9879\u76EE)${ROOM}`, "g")],
  ["\u4F4F\u5740", /(?<![0-9A-Za-z])\d{1,5} (?:[NSEW]\.? )?[A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+){0,2} (?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct)\b\.?(?:,? (?:Apt|Suite|Unit|#)\.? ?\w{1,6})?(?:, [A-Z][A-Za-z ]{1,25}, [A-Z]{2} \d{5})?/g],
  ["\u4F4F\u5740", /(?<![A-Za-z])P\.? ?O\.? Box \d{1,6}/gi]
];

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/ai-label.js
var TOOL = "(?:AIGC|AI|\u4EBA\u5DE5\u667A\u80FD|\u5927\u8BED\u8A00\u6A21\u578B|\u5927\u6A21\u578B|\u751F\u6210\u5F0F|\u667A\u80FD\u52A9\u624B|DeepSeek|Chat ?GPT|GPT|\u8C46\u5305|Kimi|\u901A\u4E49\u5343\u95EE|\u901A\u4E49|\u5343\u95EE|Qwen|\u6587\u5FC3\u4E00\u8A00|\u6587\u5C0F\u8A00|\u5143\u5B9D|\u6DF7\u5143|\u667A\u8C31\u6E05\u8A00|ChatGLM|Claude|Gemini|Copilot|\u8BAF\u98DE\u661F\u706B|\u661F\u706B|\u5373\u68A6|\u53EF\u7075|Midjourney|Stable ?Diffusion|Grok|MiniMax|\u6D77\u87BA)";
var MAKE = "(?:\u751F\u6210|\u5408\u6210|\u8F85\u52A9|\u534F\u52A9|\u521B\u4F5C|\u64B0\u5199|\u5199\u4F5C|\u5236\u4F5C|\u7ED8\u5236|\u6DA6\u8272|\u6539\u5199|\u7FFB\u8BD1|\u6821\u5BF9)";
var THING = "(?:\u6587|\u8BBA\u6587|\u6587\u7AE0|\u5185\u5BB9|\u7BC7|\u56FE|\u6BB5|\u62A5\u544A|\u7A3F\u4EF6|\u7A3F|\u4F5C\u54C1|\u89C6\u9891|\u97F3\u9891|\u56FE\u7247|\u56FE\u50CF|\u63D2\u56FE|\u914D\u56FE|\u5C01\u9762|\u6587\u5B57|\u6587\u6848|\u6458\u8981|\u8BD1\u6587)";
var SELF = `(?:[\u672C\u8BE5\u6B64]${THING}|(?:\u4EE5\u4E0A|\u4EE5\u4E0B|\u4E0A\u8FF0|\u4E0B\u8FF0|\u6587\u4E2D|\u90E8\u5206|\u5168\u90E8)${THING}|(?:\u5185\u5BB9|\u56FE\u7247|\u56FE\u50CF|\u89C6\u9891|\u97F3\u9891|\u914D\u56FE|\u63D2\u56FE|\u5C01\u9762|\u6587\u6848))`;
var NOT_NOUN = "(?!\u7684)";
var LABELS = [
  // 本文由 AI 辅助生成、部分内容由 DeepSeek 润色、该图片由人工智能合成
  `${SELF}(?:\u4E2D|\u91CC)?(?:\u5747|\u90FD|\u5168\u90E8|\u90E8\u5206|\u4E3B\u8981|\u7CFB|\u662F|\u4E3A)*(?:\u7531|\u7ECF)[^\u3002\uFF01\uFF1F\\n]{0,12}?${TOOL}[^\u3002\uFF01\uFF1F\\n]{0,10}?${MAKE}${NOT_NOUN}`,
  // 本论文使用 ChatGPT 进行了语言润色、本文借助豆包翻译
  `\u672C(?:\u6587|\u8BBA\u6587|\u62A5\u544A|\u7A3F)(?:\u5728[^\u3002\uFF01\uFF1F\\n]{0,12})?(?:\u4F7F\u7528|\u501F\u52A9|\u5229\u7528|\u91C7\u7528|\u901A\u8FC7)\u4E86?[^\u3002\uFF01\uFF1F\\n]{0,8}?${TOOL}[^\u3002\uFF01\uFF1F\\n]{0,14}?(?:\u8F85\u52A9|\u534F\u52A9|\u6DA6\u8272|\u6539\u5199|\u7FFB\u8BD1|\u6821\u5BF9|\u64B0\u5199|\u5199\u4F5C)${NOT_NOUN}`,
  // 作者在写作过程中使用了 DeepSeek；声明：撰写时借助了生成式人工智能
  `(?:\u4F5C\u8005|\u672C\u4EBA|\u7B14\u8005|\u6211\u4EEC|\u6211|\u672C\u6587|\u672C\u8BBA\u6587|\u58F0\u660E[\uFF1A:\uFF0C,]?)[^\u3002\uFF01\uFF1F\\n]{0,16}?(?:\u5199\u4F5C|\u64B0\u5199|\u884C\u6587|\u6210\u6587|\u5199\u7A3F|\u8BBA\u6587\u51C6\u5907)[^\u3002\uFF01\uFF1F\\n]{0,10}?(?:\u4F7F\u7528|\u501F\u52A9|\u5229\u7528|\u91C7\u7528)[^\u3002\uFF01\uFF1F\\n]{0,16}?${TOOL}`,
  // 句首或整句：由豆包 AI 生成
  `(?<=^|[\u3002\uFF01\uFF1F\uFF1B;\\n\uFF08(\u3010\\[])\\s*[\u7531\u7ECF][^\u3002\uFF01\uFF1F\uFF0C,\\n]{0,6}?${TOOL}[^\u3002\uFF01\uFF1F\uFF0C,\\n]{0,8}?${MAKE}(?=\\s*(?:$|[\u3002\uFF01\uFF1F\uFF1B;\uFF0C,\\n\uFF09)\u3011\\]]))`,
  // 括号里：（AI生成）【内容由 AI 生成】
  `[\uFF08(\u3010\\[]\\s*(?:[^\uFF08()\uFF09\u3010\u3011\\[\\]\\n]{0,8}[\u7531\u7ECF])?\\s*${TOOL}\\s*(?:\u5DE5\u5177|\u6A21\u578B)?(?:\u8F85\u52A9|\u534F\u52A9)?(?:\u751F\u6210|\u5408\u6210|\u521B\u4F5C|\u5236\u4F5C|\u7ED8\u5236|\u5199\u4F5C|\u6DA6\u8272|\u7FFB\u8BD1)(?:\u5408\u6210)?(?:\u5185\u5BB9|\u56FE\u7247|\u56FE\u50CF|\u4F5C\u54C1)?[^\uFF08()\uFF09\u3010\u3011\\[\\]\\n]{0,10}[\uFF09)\u3011\\]]`,
  // 整段只有标识：AI生成；人工智能生成合成内容，仅供参考
  `^[\\s*_>#]*${TOOL}\\s*(?:\u8F85\u52A9|\u534F\u52A9)?(?:\u751F\u6210|\u5408\u6210|\u521B\u4F5C|\u5236\u4F5C)(?:\u5408\u6210)?(?:\u5185\u5BB9|\u56FE\u7247|\u56FE\u50CF|\u89C6\u9891|\u97F3\u9891|\u4F5C\u54C1)?(?:[\uFF0C,\u3001\\s]*(?:\u4EC5\u4F9B\u53C2\u8003|\u8BF7\u6CE8\u610F\u7504\u522B|\u8BF7\u4ED4\u7EC6\u7504\u522B|\u6CE8\u610F\u7504\u522B|\u8BF7\u8C28\u614E\u53C2\u8003))?[\\s*_\u3002.\uFF01!]*$`,
  // 一段写完的声明：人工智能使用声明：……
  `^[\\s*_>#\u3010\\[]*[^\u3002\uFF01\uFF1F\uFF1A:\\n]{0,12}?${TOOL}[^\u3002\uFF01\uFF1F\uFF1A:\\n]{0,10}?(?:\u4F7F\u7528\u58F0\u660E|\u4F7F\u7528\u8BF4\u660E|\u4F7F\u7528\u60C5\u51B5\u8BF4\u660E|\u4F7F\u7528\u62AB\u9732|\u8F85\u52A9\u58F0\u660E|\u7684\u58F0\u660E|\u6807\u8BC6)[\u3011\\]*_\\s]*[\uFF1A:]`
].map((source) => new RegExp(source, "giu"));
var NAMES_AI = new RegExp(TOOL, "iu");

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/paper.js
var CITATIONS = new RegExp(`${/\[\d[\d\s,，、–—~-]*\]|［\d[\d\s,，、–—~-]*］|〔\d[\d\s,，、–—~-]*〕/.source}`, "gu");

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-core/dist/index.js
var DAY_MS = 24 * 60 * 60 * 1e3;
function hasAccess(state, now = Date.now()) {
  return state.pro || (state.trialUntil ?? 0) > now || state.freeQuota?.activeAllowed === true;
}
function trialDaysLeft(state, now = Date.now()) {
  const remaining = (state.trialUntil ?? 0) - now;
  return remaining > 0 ? Math.ceil(remaining / DAY_MS) : 0;
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/menu-visibility.js
function observePromoView(node, shown3, duration) {
  if (typeof window.IntersectionObserver !== "function")
    return () => {
    };
  let timer;
  let port;
  let since;
  let done = false, counted = false, total = 0, last = -1;
  const publish = (ms) => {
    const value = Math.min(6e5, Math.floor(ms));
    if (counted && duration && value > last) {
      last = value;
      duration(value);
    }
  };
  const pause = () => {
    if (since === void 0)
      return;
    total += performance.now() - since;
    since = void 0;
    publish(total);
  };
  const cancel = () => {
    clearTimeout(timer);
    port?.close();
    port = void 0;
    pause();
  };
  const commit = () => {
    if (!done && !counted && node.isConnected && !document.hidden && !node.closest("[hidden]")) {
      counted = true;
      shown3();
      if (!duration)
        stop();
    }
  };
  const check = () => {
    if (!node.isConnected)
      return stop();
    if (done || document.hidden)
      return cancel();
    const r = node.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const sample = (visible) => {
      clearTimeout(timer);
      port?.close();
      port = void 0;
      if (done)
        return;
      if (!visible)
        pause();
      else
        since ??= performance.now();
      if (since !== void 0 && performance.now() - since >= 1e3)
        commit();
      if (counted && since !== void 0 && duration) {
        const elapsed = total + performance.now() - since;
        if (last < 0 || elapsed - last >= 1e4)
          publish(elapsed);
      }
      if (!done)
        timer = setTimeout(check, visible ? 200 : 400);
    };
    const style = window.getComputedStyle(node);
    if (style.visibility !== "visible" || style.opacity === "0" || !node.contains(document.elementFromPoint(x, y)))
      return sample(false);
    if (window.parent === window || typeof MessageChannel !== "function")
      return sample(true);
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = (e) => {
      if (port === channel.port1)
        sample(e.data === true);
    };
    window.parent.postMessage({ type: "yunfan:panel-visible", x: x / innerWidth, y: y / innerHeight }, "*", [channel.port2]);
    timer = setTimeout(() => sample(true), 150);
  };
  const observer = new window.IntersectionObserver((entries) => {
    for (const entry of entries) {
      cancel();
      if (!done && entry.isIntersecting && entry.intersectionRatio >= 0.5)
        check();
    }
  }, { threshold: [0, 0.5] });
  const refresh = () => {
    cancel();
    observer.disconnect();
    if (!done && !document.hidden)
      observer.observe(node);
  };
  const click = (event) => {
    if (event.isTrusted) {
      commit();
      if (duration)
        publish(total + (since === void 0 ? 0 : performance.now() - since));
    }
  };
  function stop() {
    if (done)
      return;
    done = true;
    cancel();
    observer.disconnect();
    window.removeEventListener("pagehide", cancel);
    node.removeEventListener("click", click, true);
    document.removeEventListener("visibilitychange", refresh);
  }
  window.addEventListener("pagehide", cancel);
  node.addEventListener("click", click, true);
  document.addEventListener("visibilitychange", refresh);
  refresh();
  return stop;
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/notehandoff.js
var ZHIYUAN_SITE_APP = "zhiyuanv";
var NOTE_HANDOFF_APP = "noterecall";
var ZHIYUAN_SITE_PARTS = [
  ["rect", { x: "16", y: "16", width: "480", height: "480", rx: "114", fill: "#172554" }],
  ["path", { fill: "#1e3a8a", "fill-opacity": "0.6", d: "M130 16H382A114 114 0 0 1 496 130V232Q256 304 16 252V130A114 114 0 0 1 130 16Z" }],
  ["path", { fill: "#fff", d: "M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L130 350C122 351 117 343 120 336C160 254 202 172 236 102C238 98 241 96 244 96Z" }],
  ["path", { fill: "#93c5fd", "fill-opacity": "0.38", d: "M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L210 344C228 262 239 178 244 96Z" }],
  ["path", { fill: "#22d3ee", d: "M284 156C288 154 293 155 297 158C350 198 386 260 394 328C395 336 389 342 381 342H274C267 342 262 336 264 329C278 274 284 216 280 164C280 160 281 157 284 156Z" }],
  ["path", { fill: "#38bdf8", d: "M110 388C176 368 294 378 404 358C409 357 413 363 409 367C374 406 308 422 226 418C172 415 134 404 109 395C104 393 105 389 110 388Z" }],
  ["path", { fill: "#fbbf24", d: "M366 94C368 112 374 118 392 120C374 122 368 128 366 146C364 128 358 122 340 120C358 118 364 112 366 94Z" }]
];
var NOTE_HANDOFF_PARTS = [
  ["#111c3d", "M512 100C706 100 794 100 859 165C924 230 924 318 924 512C924 706 924 794 859 859C794 924 706 924 512 924C318 924 230 924 165 859C100 794 100 706 100 512C100 318 100 230 165 165C230 100 318 100 512 100Z"],
  ["#fff", "M272 272C356 272 428 292 485 326Q493 331 493 340V746C493 755 483 760 476 755C420 721 350 704 272 704A44 44 0 0 1 228 660V316A44 44 0 0 1 272 272Z"],
  ["#38bdf8", "M539 326C596 292 668 272 752 272A44 44 0 0 1 796 316V426A40 40 0 0 1 756 466C678 466 608 483 551 517C542 522 531 516 531 506V340Q531 331 539 326Z"],
  ["#2563eb", "M539 556C596 522 668 502 752 502A44 44 0 0 1 796 546V660A44 44 0 0 1 752 704C674 704 604 721 548 755C541 760 531 755 531 746V570Q531 561 539 556Z"]
];
var line = (stroke, d) => ["path", { d, fill: "none", stroke, "stroke-width": "22", "stroke-linecap": "round" }];
var pill = (fill, y) => ["rect", { x: "344", y, width: "104", height: "64", rx: "32", fill }];
var INKMAP_PARTS = [
  ["rect", { x: "16", y: "16", width: "480", height: "480", fill: "#1d4ed8" }],
  line("#38bdf8", "M244 256C304 256 298 134 356 134"),
  line("#34d399", "M244 256H352"),
  line("#fbbf24", "M244 256C304 256 298 378 356 378"),
  ["rect", { x: "64", y: "182", width: "194", height: "148", rx: "30", fill: "#fff" }],
  ["path", { fill: "#1e3a8a", d: "M89 296V216H105L128.7 253L152 216H168V296H151V248L128.7 278L106 248V296ZM197 216H214V256H233L205.5 298L178 256H197Z" }],
  pill("#38bdf8", "102"),
  pill("#34d399", "224"),
  pill("#fbbf24", "346")
];
function drawIcon(className, viewBox, parts) {
  const make = (tag, attributes) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes))
      node.setAttribute(name, value);
    return node;
  };
  const svg = make("svg", { class: className, viewBox, width: "40", height: "40", "aria-hidden": "true" });
  svg.append(...parts.map(([tag, attributes]) => make(tag, attributes)));
  return svg;
}
function builtInIcon({ app, title }) {
  if (app === ZHIYUAN_SITE_APP)
    return drawIcon("bundle-card-icon", "16 16 480 480", ZHIYUAN_SITE_PARTS);
  if (app === NOTE_HANDOFF_APP)
    return drawIcon("bundle-card-icon", "100 100 824 824", NOTE_HANDOFF_PARTS.map(([fill, d]) => ["path", { fill, d }]));
  if (app === "inkmap")
    return drawIcon("bundle-card-icon", "16 16 480 480", INKMAP_PARTS);
  const tile = document.createElement("span");
  tile.className = "bundle-card-icon bundle-card-letter";
  tile.setAttribute("aria-hidden", "true");
  tile.textContent = [...title.trim()][0]?.toUpperCase() ?? "";
  return tile;
}
function productIcon(product) {
  const src = promoIcon(product);
  if (!src)
    return builtInIcon(product);
  const img = document.createElement("img");
  img.className = "bundle-card-icon";
  img.alt = "";
  img.width = img.height = 40;
  img.addEventListener("error", () => img.replaceWith(builtInIcon(product)), { once: true });
  img.src = src;
  return img;
}
function fillProductCard(card, product, tag) {
  const span = (className, text3) => {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = text3;
    return node;
  };
  const text2 = span("bundle-card-text", "");
  const title = document.createElement("strong");
  title.textContent = product.title;
  text2.append(span("bundle-card-tag", tag), title, span("", product.body));
  card.classList.add("bundle-card");
  card.replaceChildren(productIcon(product), text2);
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/promo.js
var LABELS2 = {
  zh: { sponsored: "\u63A8\u5E7F", close: "\u5173\u95ED", more: "\u66F4\u591A", dismissApp: "\u4E0D\u518D\u63A8\u8350\u8FD9\u4E2A\u4EA7\u54C1" },
  en: { sponsored: "Promoted", close: "Close", more: "More", dismissApp: "Don't recommend this product" }
};
var pageLocale = () => /^zh/i.test(document.documentElement.lang || navigator.language || "") ? "zh" : "en";
function promoLabels(locale = pageLocale()) {
  return { ...LABELS2[locale] };
}
function promoAnswer(raw) {
  if (!raw || typeof raw !== "object")
    return {};
  const { item, retryInMs } = raw;
  const wait = typeof retryInMs === "number" && Number.isFinite(retryInMs) && retryInMs > 0 ? Math.min(retryInMs, 12e4) : void 0;
  return { ...item && typeof item === "object" && { item }, ...wait && { retryInMs: wait } };
}
var dismissAppLabel = () => LABELS2[pageLocale()].dismissApp;
function el(tag, className, text2) {
  const node = document.createElement(tag);
  node.className = className;
  if (text2 !== void 0)
    node.textContent = text2;
  return node;
}
function showPromo(parent, view) {
  const { item, labels } = view;
  const root = el("aside", `yf-promo yf-promo-${view.form}`);
  root.setAttribute("role", "complementary");
  root.setAttribute("aria-label", labels.sponsored);
  const notify = (event, visibleMs) => {
    if (!item.requestId)
      return view.onEvent(event);
    view.onEvent(event, { requestId: item.requestId, position: 1, visibleMs });
  };
  let gone = false;
  let menuOpen = false;
  let stopView = () => {
  };
  const remove = () => {
    stopView();
    if (gone)
      return;
    gone = true;
    document.removeEventListener("pointerdown", outside, true);
    root.remove();
  };
  const go = el("button", "yf-promo-open");
  go.type = "button";
  go.setAttribute("aria-label", item.title);
  go.title = `${item.title}
${item.body}`;
  go.addEventListener("click", () => {
    notify("clicked");
    view.open(attributedUrl(item));
    remove();
  });
  const more = el("button", "yf-promo-more", "\u22EF");
  more.type = "button";
  more.title = labels.more ?? "More";
  more.setAttribute("aria-label", labels.more ?? "More");
  more.setAttribute("aria-haspopup", "menu");
  more.setAttribute("aria-expanded", "false");
  const menu = el("div", "yf-promo-menu");
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  const entry = (label2, choose) => {
    const button = el("button", "yf-promo-menu-item", label2);
    button.type = "button";
    button.setAttribute("role", "menuitem");
    button.addEventListener("click", () => {
      choose();
      remove();
    });
    menu.append(button);
  };
  entry(labels.dismissApp || dismissAppLabel(), () => {
    notify("dismissed_app");
    view.onNever?.("app");
  });
  const setMenu = (open, focus = false) => {
    menuOpen = open;
    menu.hidden = !open;
    more.setAttribute("aria-expanded", String(open));
    if (open)
      menu.querySelector("button")?.focus();
    else if (focus)
      more.focus();
  };
  more.addEventListener("click", () => setMenu(!menuOpen));
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      setMenu(false, true);
    }
  });
  function outside(event) {
    if (menuOpen && event.target instanceof Node && !menu.contains(event.target) && event.target !== more)
      setMenu(false);
  }
  document.addEventListener("pointerdown", outside, true);
  const close = el("button", "yf-promo-close", "\xD7");
  close.type = "button";
  close.title = labels.close;
  close.setAttribute("aria-label", labels.close);
  close.addEventListener("click", () => {
    notify("dismissed");
    remove();
  });
  const corner = el("div", "yf-promo-corner");
  corner.append(el("span", "yf-promo-tag", labels.sponsored), more, close, menu);
  const body = el("div", "yf-promo-body");
  body.append(corner, el("strong", "yf-promo-title", item.title), el("p", "yf-promo-text", item.body));
  if (parent.classList.contains("upgrade-promo"))
    body.append(el("span", "yf-promo-cta", (item.cta || item.title).replace(/\s*→$/, "") + " \u2192"));
  root.append(go, productIcon(item), body);
  parent.append(root);
  if (item.requestId && typeof window.IntersectionObserver === "function") {
    stopView = observePromoView(root, () => notify("shown"), (ms) => notify("visible", ms));
  } else if (item.placement === "tools_menu" || window.parent !== window && typeof window.IntersectionObserver === "function" && item.placement !== "paywall")
    stopView = observePromoView(root, () => notify("shown"));
  else
    notify("shown");
  return remove;
}
function fillToolEntry(card, tool, locale) {
  fillProductCard(card, tool, LABELS2[locale ?? pageLocale()].sponsored);
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/more-tools.js
var HEADING = { zh: "\u66F4\u591A\u5DE5\u5177", en: "More tools" };
function mountMoreTools(host, options = {}) {
  mountPaywallCard(host, options);
  const panel = document.querySelector("#account-panel");
  if (!panel)
    return;
  const label2 = options.label ?? HEADING[options.locale ?? (/^zh/i.test(document.documentElement.lang || navigator.language || "") ? "zh" : "en")];
  const fixed = panel.querySelector("#account-buy-bundle");
  if (fixed)
    fixed.style.display = "none";
  watchTools(panel, host, label2, options.signal, options.locale);
}
var activeMenus = /* @__PURE__ */ new WeakMap();
function mountPaidCatalog(panel, host) {
  return activeMenus.has(panel) ? () => {
  } : watchTools(panel, host);
}
function watchTools(panel, host, label2, signal, locale) {
  activeMenus.get(panel)?.();
  const paidOnly = label2 === void 0;
  let section;
  let drawn = "";
  let asked = 0;
  let views = [];
  const clear = () => {
    views.splice(0).forEach((stop2) => stop2());
    section?.remove();
    section = void 0;
    drawn = "";
  };
  const load = async () => {
    const turn = ++asked;
    const paid = panel.dataset.paid === "true";
    if (panel.hidden || section && section.dataset.paid !== String(paid))
      clear();
    if (panel.hidden || signal?.aborted || paidOnly && !paid)
      return;
    const result = await host.moreTools().catch(() => void 0);
    if (turn !== asked || panel.hidden || signal?.aborted || result === void 0)
      return;
    const entries = sanitizePromoItems(result);
    const catalog = paid ? entries.find((tool) => tool.app === "zhiyuanv") : void 0;
    const tools = entries.filter((tool) => (!paidOnly || tool.id.startsWith("rr-")) && (!catalog || tool.app !== catalog.app));
    const list2 = JSON.stringify([catalog, tools]);
    if (list2 === drawn)
      return;
    clear();
    drawn = list2;
    if (!catalog && !tools.length)
      return;
    section = document.createElement("div");
    section.id = "account-tools";
    section.className = "account-tools";
    section.dataset.paid = String(paid);
    if (catalog)
      appendCards(section, [catalog], host, locale, true);
    if (tools.length) {
      const heading = document.createElement("p");
      heading.textContent = label2 ?? HEADING[locale ?? (/^zh/i.test(document.documentElement.lang || navigator.language || "") ? "zh" : "en")];
      section.append(heading);
      appendCards(section, tools, host, locale);
    }
    const feedback = panel.querySelector("#account-feedback-bar");
    if (feedback)
      feedback.before(section);
    else
      panel.append(section);
    const displayed = catalog ? [catalog, ...tools] : tools;
    views = Array.from(section.querySelectorAll("button"), (button, i) => watchEntry(button, host, displayed[i], i + 1));
  };
  const observer = new window.MutationObserver(() => void load());
  const stop = () => {
    if (activeMenus.get(panel) !== stop)
      return;
    ++asked;
    observer.disconnect();
    activeMenus.delete(panel);
    clear();
  };
  activeMenus.set(panel, stop);
  observer.observe(panel, { attributes: true, attributeFilter: ["hidden", "data-paid", "data-promo-pref"] });
  signal?.addEventListener("abort", stop, { once: true });
  void load();
  return stop;
}
function mountPaywallCard(host, options) {
  const paywall = document.querySelector("#upgrade");
  const card = document.querySelector("#buy-bundle");
  if (!paywall || !card)
    return;
  let drawn = "";
  let shown3;
  let stopView = () => {
  };
  let asking = false;
  const load = async () => {
    if (paywall.hidden || card.hidden) {
      stopView();
      drawn = "";
      return;
    }
    if (asking)
      return;
    asking = true;
    const tools = await host.moreTools().catch(() => void 0);
    asking = false;
    if (!tools || options.signal?.aborted || paywall.hidden || card.hidden)
      return;
    shown3 = tools[0];
    card.style.display = shown3 ? "" : "none";
    const next = JSON.stringify(shown3 ?? null);
    if (next === drawn)
      return;
    stopView();
    if (!shown3) {
      drawn = "";
      delete card.dataset.promo;
      return;
    }
    const id = shown3.id;
    stopView = observePromoView(card, () => host.promoEvent(id, "shown", "popup"));
    drawn = next;
    fillToolEntry(card, shown3, options.locale);
    card.dataset.promo = shown3.id;
    card.href = attributedUrl(shown3);
  };
  card.addEventListener("click", () => {
    if (shown3)
      host.promoEvent(shown3.id, "clicked", "popup");
  }, options.signal && { signal: options.signal });
  const observer = new window.MutationObserver(() => void load());
  for (const one of [paywall, card])
    observer.observe(one, { attributes: true, attributeFilter: ["hidden"] });
  options.signal?.addEventListener("abort", () => {
    stopView();
    observer.disconnect();
  }, { once: true });
  void load();
}
function menuEvent(host, item, position, event, visibleMs) {
  if (item.requestId)
    host.promoEvent(item.id, event, "inline", { requestId: item.requestId, position, visibleMs });
  else if (event !== "visible")
    host.promoEvent(item.id, event, "inline");
}
function watchEntry(button, host, item, position) {
  return observePromoView(button, () => menuEvent(host, item, position, "shown"), item.requestId ? (ms) => menuEvent(host, item, position, "visible", ms) : void 0);
}
function appendCards(section, tools, host, locale, catalog = false) {
  for (const tool of tools) {
    const button = document.createElement("button");
    button.type = "button";
    fillToolEntry(button, tool, locale);
    if (catalog)
      button.classList.add("account-catalog");
    button.addEventListener("click", () => {
      menuEvent(host, tool, Array.from(section.querySelectorAll("button")).indexOf(button) + 1, "clicked");
      host.openExternalUrl(attributedUrl(tool));
    });
    section.append(button);
  }
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/paywall-promo.js
function loadPaywallPromo(slot, host, locale, visible) {
  let stopped = false;
  let remove;
  let observer;
  const stop = () => {
    stopped = true;
    observer?.disconnect();
    remove?.();
    slot.hidden = true;
  };
  async function load() {
    if (host.capabilities.promo === "none" || !host.paywallPromo || !host.promoEvent || !visible())
      return;
    const [item] = sanitizePromoItems([await host.paywallPromo()]);
    if (stopped || !visible() || !slot.isConnected || !item?.placements?.includes(PROMO_PAYWALL_PLACEMENT))
      return;
    if (item.forms && !item.forms.includes("inline"))
      return;
    let shown3 = false;
    const impression = () => {
      if (shown3 || stopped || !visible())
        return;
      shown3 = true;
      observer?.disconnect();
      host.promoEvent?.(item.id, "shown", "inline");
    };
    slot.hidden = false;
    remove = showPromo(slot, {
      item,
      form: "inline",
      labels: promoLabels(locale),
      open(url) {
        if (host.openExternalUrl)
          host.openExternalUrl(url);
        else
          window.open(url, "_blank", "noopener,noreferrer");
      },
      onEvent(event) {
        if (event === "shown") {
          if (typeof IntersectionObserver === "undefined")
            return impression();
          observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting))
              impression();
          });
          observer.observe(slot);
          return;
        }
        impression();
        host.promoEvent?.(item.id, event, "inline");
        stop();
      }
    });
  }
  void load().catch(stop);
  return stop;
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/editor-frame.js
var EDITOR_OPEN_MESSAGE = "yunfan-open";
function editorOpener() {
  if (typeof window === "undefined" || window.parent === window)
    return void 0;
  const outer = window.location?.ancestorOrigins?.[0];
  if (!outer?.startsWith("vscode-webview://"))
    return void 0;
  return (url) => window.parent.postMessage({ type: EDITOR_OPEN_MESSAGE, url }, outer);
}
var EDITOR_COPY_MESSAGE = "yunfan-copy";
var EDITOR_COPIED_MESSAGE = "yunfan-copied";
async function copyText(text2) {
  const outer = typeof window === "undefined" || window.parent === window ? void 0 : window.location?.ancestorOrigins?.[0];
  if (!outer?.startsWith("vscode-webview://"))
    return navigator.clipboard.writeText(text2);
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const finish = (ok) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      if (ok)
        resolve();
      else
        reject(new Error("The editor did not copy the text"));
    };
    const receive = (event) => {
      if (event.source === window.parent && event.data?.type === EDITOR_COPIED_MESSAGE && event.data.id === id)
        finish(event.data.ok === true);
    };
    const timer = window.setTimeout(() => finish(false), 3e3);
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: EDITOR_COPY_MESSAGE, id, text: text2 }, outer);
  });
}
var EDITOR_THEME_MESSAGE = "yunfan-theme";
function followColorScheme(signal) {
  const scheme = typeof window === "undefined" ? void 0 : window.matchMedia?.("(prefers-color-scheme: dark)");
  if (!scheme)
    return;
  let told;
  const apply = () => {
    const dark = told ?? scheme.matches;
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("light", !dark);
  };
  const outer = window.parent === window ? void 0 : window.location?.ancestorOrigins?.[0];
  if (outer?.startsWith("vscode-webview://")) {
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent || event.data?.type !== EDITOR_THEME_MESSAGE)
        return;
      told = event.data.dark === true;
      apply();
    }, signal ? { signal } : void 0);
    window.parent.postMessage({ type: EDITOR_THEME_MESSAGE }, outer);
  }
  apply();
  scheme.addEventListener?.("change", apply);
  signal?.addEventListener("abort", () => scheme.removeEventListener?.("change", apply), { once: true });
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/new-version.js
var SEEN = "yunfan.newVersion.seen";
function createNewVersionView(options) {
  const { t, panel, openDownload } = options;
  let drawn = "";
  let card;
  let line2;
  const seen = () => {
    try {
      return localStorage.getItem(SEEN);
    } catch {
      return null;
    }
  };
  function content(next) {
    const title = document.createElement("strong");
    title.textContent = t("newVersionTitle", { version: next.version });
    const text2 = document.createElement("span");
    text2.textContent = t(`newVersion.${next.how}`);
    const nodes = [title, text2];
    if (next.command) {
      const command = document.createElement("code");
      command.textContent = next.command;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = t("newVersionCopy");
      copy.addEventListener("click", () => {
        void copyText(next.command).then(() => {
          copy.textContent = t("newVersionCopied");
        }, () => {
        });
      });
      nodes.push(command, copy);
    } else if (next.how === "reinstall" && openDownload) {
      const open = document.createElement("button");
      open.type = "button";
      open.textContent = t("newVersionDownload");
      open.addEventListener("click", openDownload);
      nodes.push(open);
    }
    return nodes;
  }
  function remove() {
    card?.remove();
    line2?.remove();
    card = line2 = void 0;
    drawn = "";
  }
  return {
    remove,
    show(next) {
      const key = next ? JSON.stringify(next) : "";
      if (key === drawn)
        return;
      remove();
      drawn = key;
      if (!next)
        return;
      line2 = document.createElement("div");
      line2.className = "account-new-version";
      line2.append(...content(next));
      const feedback = panel.querySelector("#account-feedback-bar");
      if (feedback)
        feedback.before(line2);
      else
        panel.append(line2);
      if (seen() === next.version)
        return;
      card = document.createElement("div");
      card.className = "new-version-card";
      card.setAttribute("role", "status");
      const close = document.createElement("button");
      close.type = "button";
      close.className = "new-version-close";
      close.textContent = "\xD7";
      close.setAttribute("aria-label", t("newVersionClose"));
      close.addEventListener("click", () => {
        try {
          localStorage.setItem(SEEN, next.version);
        } catch {
        }
        card?.remove();
        card = void 0;
      });
      card.append(...content(next), close);
      document.body.append(card);
    }
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/feedback.js
var MAX_IMAGES = 4;
var MAX_IMAGE_BYTES = 512 * 1024;
var MAX_CANVAS_EDGE = 1600;
var ALLOWED_MIMES = /* @__PURE__ */ new Set(["image/webp", "image/png", "image/jpeg", "image/gif"]);
var DRAFT_KEY = "yunfan_feedback_draft_v1";
function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}
function estimateDataUrlBytes(dataUrl) {
  const comma = dataUrl.indexOf(",");
  if (comma < 0)
    return dataUrl.length;
  return Math.floor((dataUrl.length - comma - 1) * 3 / 4);
}
function loadImageElement(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    img.src = url;
  });
}
async function compressFeedbackImage(file, ui) {
  const mime = (file.type || "").toLowerCase();
  if (!ALLOWED_MIMES.has(mime)) {
    throw new Error(ui.t("feedbackImageTypeError"));
  }
  const probe = document.createElement("canvas");
  let ctx = null;
  try {
    ctx = probe.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx || mime === "image/gif" && file.size <= MAX_IMAGE_BYTES) {
    if (file.size > MAX_IMAGE_BYTES)
      throw new Error(ui.t("feedbackImageSizeError"));
    const buf = await file.arrayBuffer();
    return { data: `data:${mime};base64,${arrayBufferToBase64(buf)}`, mimeType: mime };
  }
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  for (const maxEdge of [MAX_CANVAS_EDGE, 1100, 800]) {
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    probe.width = Math.max(1, Math.round(srcW * scale));
    probe.height = Math.max(1, Math.round(srcH * scale));
    const drawCtx = probe.getContext("2d");
    if (!drawCtx)
      break;
    drawCtx.clearRect(0, 0, probe.width, probe.height);
    drawCtx.drawImage(img, 0, 0, probe.width, probe.height);
    let dataUrl = probe.toDataURL("image/webp", 0.82);
    let outMime = "image/webp";
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = probe.toDataURL("image/jpeg", 0.78);
      outMime = "image/jpeg";
    }
    if (estimateDataUrlBytes(dataUrl) <= MAX_IMAGE_BYTES) {
      return { data: dataUrl, mimeType: outMime };
    }
  }
  throw new Error(ui.t("feedbackImageSizeError"));
}
function readDraft() {
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}
function writeDraft(text2) {
  try {
    if (text2)
      sessionStorage.setItem(DRAFT_KEY, text2);
    else
      sessionStorage.removeItem(DRAFT_KEY);
  } catch {
  }
}
function formatShortTime(iso, tag) {
  const date2 = new Date(iso);
  if (Number.isNaN(date2.getTime()))
    return iso.slice(0, 16).replace("T", " ");
  return new Intl.DateTimeFormat(tag, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date2);
}
function createFeedbackController(api, ui, options = {}) {
  const root = document.querySelector("#yunfan-feedback");
  const banner = document.querySelector("#yunfan-review-banner");
  const panelBar = document.querySelector("#account-feedback-bar");
  const panelBtn = document.querySelector("#account-feedback-btn");
  const panelUnread = document.querySelector("#account-feedback-unread");
  const avatarDot = document.querySelector("#account-unread-dot");
  const paywallWrap = document.querySelector("#upgrade-feedback-wrap");
  const paywallBtn = document.querySelector("#upgrade-feedback-btn");
  if (!root) {
    return {
      isOpen: () => false,
      open() {
      },
      close() {
      },
      showReviewBanner() {
      },
      syncAccount() {
      },
      async refreshUnread() {
      },
      dispose() {
      }
    };
  }
  ui.applyI18n(root);
  if (banner)
    ui.applyI18n(banner);
  if (panelBar)
    panelBar.hidden = false;
  if (paywallWrap)
    paywallWrap.hidden = false;
  const q = (sel) => root.querySelector(sel);
  const tabCompose = q("#yf-fb-tab-compose");
  const tabMine = q("#yf-fb-tab-mine");
  const mineBadge = q("#yf-fb-mine-badge");
  const closeBtn = q("#yf-fb-close");
  const composePane = q("#yf-fb-compose-pane");
  const dropzone = q("#yf-fb-dropzone");
  const contentInput = q("#yf-fb-content");
  const thumbsWrap = q("#yf-fb-thumbs");
  const addImgBtn = q("#yf-fb-add-img");
  const fileInput = q("#yf-fb-file");
  const contactField = q("#yf-fb-contact-field");
  const contactInput = q("#yf-fb-contact");
  const contactSigned = q("#yf-fb-contact-signed");
  const statusEl = q("#yf-fb-status");
  const submitBtn = q("#yf-fb-submit");
  const minePane = q("#yf-fb-mine-pane");
  const mineList = q("#yf-fb-mine-list");
  const threadView = q("#yf-fb-thread-view");
  const backBtn = q("#yf-fb-back");
  const threadMsgs = q("#yf-fb-thread-msgs");
  const replyForm = q("#yf-fb-reply-form");
  const replyText = q("#yf-fb-reply-text");
  const replyThumbs = q("#yf-fb-reply-thumbs");
  const replyAddImg = q("#yf-fb-reply-add-img");
  const replyFile = q("#yf-fb-reply-file");
  const replyStatus = q("#yf-fb-reply-status");
  const replySubmit = q("#yf-fb-reply-submit");
  const zoomOverlay = q("#yf-fb-zoom");
  const zoomImg = q("#yf-fb-zoom-img");
  let disposed = false;
  let activeTab = "compose";
  let category = "bug";
  let stagedCompose = [];
  let stagedReply = [];
  let tickets = [];
  let activeThread = null;
  let unreadCount = 0;
  let sending = false;
  let triggerEl = null;
  const cleanups = [];
  function listen(target, type, fn) {
    target.addEventListener(type, fn);
    cleanups.push(() => target.removeEventListener(type, fn));
  }
  contentInput.value = readDraft();
  function setStatus(el2, text2, kind = "error") {
    if (kind === "hide" || !text2) {
      el2.hidden = true;
      el2.textContent = "";
      return;
    }
    el2.dataset.state = kind === "ok" ? "buy" : "error";
    el2.textContent = text2;
    el2.hidden = false;
  }
  function updateUnreadBadges(count) {
    unreadCount = Math.max(0, count);
    const show = unreadCount > 0;
    const pillText = show ? ui.t("feedbackUnreadPill", { count: unreadCount }) : "";
    if (avatarDot)
      avatarDot.hidden = !show;
    if (panelUnread) {
      panelUnread.hidden = !show;
      panelUnread.textContent = pillText;
    }
    mineBadge.hidden = !show;
    mineBadge.textContent = pillText;
  }
  function openZoom(src) {
    if (!src)
      return;
    zoomImg.src = src;
    zoomOverlay.hidden = false;
  }
  function renderThumbs(container, list2, addBtn) {
    container.textContent = "";
    list2.forEach((img, index) => {
      const item = document.createElement("div");
      item.className = "yf-fb-thumb";
      const pic = document.createElement("img");
      pic.src = img.data;
      pic.alt = "";
      pic.addEventListener("click", () => openZoom(img.data));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "yf-fb-thumb-del";
      del.textContent = "\xD7";
      del.title = ui.t("feedbackRemoveImage");
      del.setAttribute("aria-label", ui.t("feedbackRemoveImage"));
      del.addEventListener("click", () => {
        list2.splice(index, 1);
        renderThumbs(container, list2, addBtn);
      });
      item.append(pic, del);
      container.appendChild(item);
    });
    addBtn.hidden = list2.length >= MAX_IMAGES;
  }
  async function ingestFiles(files, list2, container, addBtn, errEl) {
    setStatus(errEl, "", "hide");
    for (const blob of files) {
      if (list2.length >= MAX_IMAGES) {
        setStatus(errEl, ui.t("feedbackImageLimitError"), "error");
        break;
      }
      try {
        const compressed = await compressFeedbackImage(blob, ui);
        if (disposed)
          return;
        list2.push(compressed);
        renderThumbs(container, list2, addBtn);
      } catch (err) {
        setStatus(errEl, err instanceof Error ? err.message : String(err), "error");
      }
    }
  }
  function bindImageInputs(textarea, zone, pickerBtn, picker, getList, thumbsEl, errEl) {
    listen(textarea, "paste", (event) => {
      const items = event.clipboardData?.items;
      if (!items)
        return;
      const blobs = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.type.startsWith("image/")) {
          const file = it.getAsFile();
          if (file)
            blobs.push(file);
        }
      }
      if (blobs.length) {
        event.preventDefault();
        void ingestFiles(blobs, getList(), thumbsEl, pickerBtn, errEl);
      }
    });
    listen(zone, "dragover", (event) => {
      if (event.dataTransfer?.types.includes("Files")) {
        event.preventDefault();
        zone.classList.add("is-dragover");
      }
    });
    listen(zone, "dragleave", () => zone.classList.remove("is-dragover"));
    listen(zone, "drop", (event) => {
      zone.classList.remove("is-dragover");
      const files = event.dataTransfer?.files;
      if (!files?.length)
        return;
      const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (imgs.length) {
        event.preventDefault();
        void ingestFiles(imgs, getList(), thumbsEl, pickerBtn, errEl);
      }
    });
    listen(pickerBtn, "click", () => picker.click());
    listen(picker, "change", () => {
      if (picker.files?.length) {
        void ingestFiles(Array.from(picker.files), getList(), thumbsEl, pickerBtn, errEl);
      }
      picker.value = "";
    });
  }
  bindImageInputs(contentInput, dropzone, addImgBtn, fileInput, () => stagedCompose, thumbsWrap, statusEl);
  bindImageInputs(replyText, replyForm, replyAddImg, replyFile, () => stagedReply, replyThumbs, replyStatus);
  listen(contentInput, "input", () => writeDraft(contentInput.value));
  root.querySelectorAll("[data-fb-cat]").forEach((btn) => {
    listen(btn, "click", () => {
      category = btn.dataset.fbCat || "bug";
      root.querySelectorAll("[data-fb-cat]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
    });
  });
  function categoryLabel(cat) {
    switch (cat) {
      case "feature":
        return ui.t("feedbackCatFeature");
      case "billing":
        return ui.t("feedbackCatBilling");
      case "ux":
        return ui.t("feedbackCatUx");
      default:
        return ui.t("feedbackCatBug");
    }
  }
  function renderMineList() {
    threadView.hidden = true;
    mineList.hidden = false;
    mineList.textContent = "";
    if (!tickets.length) {
      const empty = document.createElement("p");
      empty.className = "yf-fb-empty";
      empty.textContent = ui.t("feedbackMineEmpty");
      mineList.appendChild(empty);
      return;
    }
    for (const item of tickets) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `yf-fb-row${item.unread ? " is-unread" : ""}`;
      const top = document.createElement("div");
      top.className = "yf-fb-row-top";
      const statusSpan = document.createElement("span");
      statusSpan.className = `yf-fb-status-pill is-${item.status}`;
      statusSpan.textContent = ui.t(item.status === "closed" ? "feedbackStatusClosed" : "feedbackStatusOpen");
      const catSpan = document.createElement("span");
      catSpan.className = "yf-fb-cat-tag";
      catSpan.textContent = categoryLabel(item.category);
      top.append(statusSpan, catSpan);
      if (item.unread) {
        const unreadSpan = document.createElement("span");
        unreadSpan.className = "account-feedback-pill";
        unreadSpan.textContent = ui.t("feedbackNewReply");
        top.appendChild(unreadSpan);
      }
      const timeSpan = document.createElement("span");
      timeSpan.className = "yf-fb-time";
      timeSpan.textContent = formatShortTime(item.updatedAt || item.createdAt, ui.dateTag?.() ?? (ui.locale() === "zh" ? "zh-CN" : "en-US"));
      top.appendChild(timeSpan);
      const summary = document.createElement("p");
      summary.className = "yf-fb-row-text";
      summary.textContent = item.content;
      row.append(top, summary);
      if (item.lastReply) {
        const replyLine = document.createElement("p");
        replyLine.className = "yf-fb-row-reply";
        replyLine.textContent = `\u{1F4AC} ${item.lastReply}`;
        row.appendChild(replyLine);
      }
      row.addEventListener("click", () => void openThread(item.id));
      mineList.appendChild(row);
    }
  }
  function renderThread(ticket) {
    activeThread = ticket;
    mineList.hidden = true;
    threadView.hidden = false;
    threadMsgs.textContent = "";
    const msgs = ticket.messages?.length ? ticket.messages : [{ id: 0, senderType: "user", senderName: "", content: ticket.content, images: [], createdAt: ticket.createdAt }];
    for (const m of msgs) {
      const bubble = document.createElement("div");
      bubble.className = `yf-fb-msg is-${m.senderType}`;
      const meta = document.createElement("div");
      meta.className = "yf-fb-msg-meta";
      const who = document.createElement("strong");
      who.textContent = m.senderName || (m.senderType === "support" ? "Support" : "You");
      const when = document.createElement("span");
      when.textContent = formatShortTime(m.createdAt, ui.dateTag?.() ?? (ui.locale() === "zh" ? "zh-CN" : "en-US"));
      meta.append(who, when);
      bubble.appendChild(meta);
      if (m.content) {
        const body = document.createElement("p");
        body.className = "yf-fb-msg-text";
        body.textContent = m.content;
        bubble.appendChild(body);
      }
      if (m.images?.length) {
        const strip = document.createElement("div");
        strip.className = "yf-fb-msg-imgs";
        for (const url of m.images) {
          const img = document.createElement("img");
          img.src = url;
          img.alt = "";
          img.loading = "lazy";
          img.addEventListener("click", () => openZoom(url));
          strip.appendChild(img);
        }
        bubble.appendChild(strip);
      }
      threadMsgs.appendChild(bubble);
    }
    threadMsgs.scrollTop = threadMsgs.scrollHeight;
  }
  async function loadMine() {
    mineList.hidden = false;
    threadView.hidden = true;
    mineList.innerHTML = `<p class="yf-fb-empty"></p>`;
    mineList.querySelector("p").textContent = ui.t("feedbackMineLoading");
    try {
      const res = await api.list({ live: true });
      if (disposed)
        return;
      tickets = res.items ?? [];
      updateUnreadBadges(res.unreadCount ?? 0);
      renderMineList();
    } catch (err) {
      if (disposed)
        return;
      mineList.innerHTML = `<p class="yf-fb-empty"></p>`;
      mineList.querySelector("p").textContent = err instanceof Error ? err.message : String(err);
    }
  }
  async function openThread(id) {
    setStatus(replyStatus, "", "hide");
    try {
      const full = await api.get(id);
      if (disposed)
        return;
      const idx = tickets.findIndex((t) => t.id === id);
      if (idx >= 0) {
        tickets[idx] = { ...tickets[idx], ...full, unread: false };
      }
      updateUnreadBadges(tickets.filter((t) => t.unread).length);
      renderThread(full);
    } catch (err) {
      if (!disposed)
        options.toast?.(err instanceof Error ? err.message : String(err));
    }
  }
  function switchTab(tab, fetchMine = true) {
    activeTab = tab;
    const isCompose = tab === "compose";
    tabCompose.classList.toggle("is-active", isCompose);
    tabCompose.setAttribute("aria-selected", String(isCompose));
    tabMine.classList.toggle("is-active", !isCompose);
    tabMine.setAttribute("aria-selected", String(!isCompose));
    composePane.hidden = !isCompose;
    minePane.hidden = isCompose;
    if (!isCompose) {
      if (fetchMine)
        void loadMine();
    } else {
      contentInput.focus();
    }
  }
  listen(tabCompose, "click", () => switchTab("compose"));
  listen(tabMine, "click", () => switchTab("mine"));
  listen(backBtn, "click", () => {
    activeThread = null;
    renderMineList();
  });
  listen(composePane, "submit", (event) => {
    event.preventDefault();
    if (sending)
      return;
    const text2 = contentInput.value.trim();
    const images = stagedCompose.map((x) => ({ data: x.data, mimeType: x.mimeType }));
    if (!text2 && !images.length) {
      setStatus(statusEl, ui.t("feedbackEmptyError"), "error");
      contentInput.focus();
      return;
    }
    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = ui.t("feedbackSubmitting");
    setStatus(statusEl, "", "hide");
    void api.submit({
      category,
      content: text2,
      ...contactInput.value.trim() && { contact: contactInput.value.trim() },
      ...images.length && { images }
    }).then((created) => {
      if (disposed)
        return;
      contentInput.value = "";
      writeDraft("");
      stagedCompose = [];
      renderThumbs(thumbsWrap, stagedCompose, addImgBtn);
      tickets = [created, ...tickets.filter((t) => t.id !== created.id)];
      options.toast?.(ui.t("feedbackSubmitted"));
      setStatus(statusEl, ui.t("feedbackSubmitted"), "ok");
      switchTab("mine", false);
      renderThread(created);
    }).catch((err) => {
      if (!disposed)
        setStatus(statusEl, err instanceof Error ? err.message : String(err), "error");
    }).finally(() => {
      if (disposed)
        return;
      sending = false;
      submitBtn.disabled = false;
      submitBtn.textContent = ui.t("feedbackSubmit");
    });
  });
  listen(replyForm, "submit", (event) => {
    event.preventDefault();
    if (sending || !activeThread)
      return;
    const text2 = replyText.value.trim();
    const images = stagedReply.map((x) => ({ data: x.data, mimeType: x.mimeType }));
    if (!text2 && !images.length) {
      setStatus(replyStatus, ui.t("feedbackEmptyError"), "error");
      replyText.focus();
      return;
    }
    sending = true;
    replySubmit.disabled = true;
    setStatus(replyStatus, "", "hide");
    void api.reply(activeThread.id, { content: text2, ...images.length && { images } }).then((updated) => {
      if (disposed)
        return;
      replyText.value = "";
      stagedReply = [];
      renderThumbs(replyThumbs, stagedReply, replyAddImg);
      const idx = tickets.findIndex((t) => t.id === updated.id);
      if (idx >= 0)
        tickets[idx] = updated;
      renderThread(updated);
    }).catch((err) => {
      if (!disposed)
        setStatus(replyStatus, err instanceof Error ? err.message : String(err), "error");
    }).finally(() => {
      if (disposed)
        return;
      sending = false;
      replySubmit.disabled = false;
    });
  });
  function open(tab, trigger) {
    if (disposed)
      return;
    if (root.hidden) {
      triggerEl = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      options.track?.("feedback_open");
    }
    if (banner)
      banner.hidden = true;
    setStatus(statusEl, "", "hide");
    root.hidden = false;
    options.onModalToggle?.(true);
    const targetTab = tab ?? (unreadCount > 0 ? "mine" : "compose");
    switchTab(targetTab);
  }
  function close(restoreFocus = false) {
    if (!zoomOverlay.hidden) {
      zoomOverlay.hidden = true;
      zoomImg.removeAttribute("src");
      return;
    }
    if (root.hidden)
      return;
    root.hidden = true;
    options.onModalToggle?.(false);
    if (restoreFocus && triggerEl?.getClientRects().length) {
      triggerEl.focus();
    }
    triggerEl = null;
  }
  listen(closeBtn, "click", () => close(true));
  listen(root, "pointerdown", (e) => {
    if (e.target === root)
      close(true);
  });
  listen(zoomOverlay, "click", () => {
    zoomOverlay.hidden = true;
    zoomImg.removeAttribute("src");
  });
  if (panelBtn)
    listen(panelBtn, "click", () => open(void 0, panelBtn));
  if (paywallBtn)
    listen(paywallBtn, "click", () => open("compose", paywallBtn));
  if (banner) {
    const goodBtn = banner.querySelector("#yf-rev-good");
    const fbBtn = banner.querySelector("#yf-rev-feedback");
    const revClose = banner.querySelector("#yf-rev-close");
    if (goodBtn) {
      listen(goodBtn, "click", () => {
        banner.hidden = true;
        options.track?.("review_star_click");
        void api.openReview?.();
      });
    }
    if (fbBtn) {
      listen(fbBtn, "click", () => {
        banner.hidden = true;
        options.track?.("review_feedback_click");
        open("compose", fbBtn);
      });
    }
    if (revClose) {
      listen(revClose, "click", () => {
        banner.hidden = true;
      });
    }
  }
  async function refreshUnread() {
    try {
      const res = await api.list();
      if (disposed)
        return;
      tickets = res.items ?? [];
      updateUnreadBadges(res.unreadCount ?? 0);
    } catch {
    }
  }
  return {
    isOpen: () => !root.hidden,
    open,
    close,
    showReviewBanner() {
      if (disposed || !banner || !root.hidden)
        return;
      banner.hidden = false;
      options.track?.("review_prompt_view");
    },
    syncAccount(accountLabel, isSignedIn) {
      if (isSignedIn && accountLabel) {
        contactField.hidden = true;
        contactSigned.hidden = false;
        contactSigned.textContent = ui.t("feedbackContactSignedIn", { account: accountLabel });
      } else {
        contactField.hidden = false;
        contactSigned.hidden = true;
      }
    },
    refreshUnread,
    dispose() {
      if (disposed)
        return;
      disposed = true;
      root.hidden = true;
      zoomOverlay.hidden = true;
      if (banner)
        banner.hidden = true;
      for (const undo of cleanups.splice(0))
        undo();
    }
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/phone-sign-in.js
function createPhoneSignIn({ t, applyI18n, locale, hasDomesticWechat }, api, onSignedIn, magicLinkMode = false, appleMode = false, onWebPayment) {
  const template = document.querySelector("#phone-sign-in-template");
  const form = template.content.firstElementChild.cloneNode(true);
  const title = form.querySelector("#phone-sign-in-title");
  const subtitle = form.querySelector(".phone-sign-in-sub");
  const phone = form.querySelector("#sign-in-phone");
  const code = form.querySelector("#sign-in-code");
  const wechatTxField = form.querySelector("#wechat-tx-field");
  const wechatTxInput = form.querySelector("#sign-in-wechat-tx");
  const toggleWechatTx = form.querySelector("#toggle-wechat-tx");
  const webPayment = form.querySelector("#sign-in-web-payment");
  const send = form.querySelector("#send-phone-code");
  const submit = form.querySelector("button[type=submit]");
  const cancel = form.querySelector("#cancel-phone-sign-in");
  const status = form.querySelector("#phone-sign-in-status");
  const emailRow = send.parentElement;
  const codeField = code.parentElement;
  let busy = false;
  let verifying = false;
  let forPurchase = false;
  let forBindEmail = false;
  let showWechatTx = false;
  let onVerified;
  let retryAt = 0;
  let codeSent = false;
  let timer = 0;
  let trigger;
  let request = 0;
  let lastAutoSubmitted = "";
  let lastNotProKey = "";
  let message;
  function render() {
    window.clearTimeout(timer);
    const seconds = Math.max(0, Math.ceil((retryAt - Date.now()) / 1e3));
    title.textContent = t(forBindEmail ? "bindEmailTitle" : forPurchase ? "phoneSignInForPay" : "phoneSignIn");
    subtitle.textContent = t(forBindEmail ? "bindEmailSub" : forPurchase ? "phoneSignInForPaySub" : magicLinkMode ? "phoneSignInSubMagic" : "phoneSignInSub");
    submit.textContent = t(forBindEmail ? "bindEmailSubmit" : forPurchase ? "phoneVerifyAndPay" : "phoneVerifySubmit");
    const allowTxRecovery = !forPurchase && !forBindEmail && !appleMode && locale() === "zh" && hasDomesticWechat?.() !== false && Boolean(wechatTxField && toggleWechatTx);
    if (toggleWechatTx) {
      toggleWechatTx.hidden = !allowTxRecovery;
      toggleWechatTx.disabled = busy;
      toggleWechatTx.textContent = t(showWechatTx ? "wechatTxToggleHide" : "wechatTxToggle");
    }
    if (webPayment) {
      webPayment.hidden = !onWebPayment || forPurchase || forBindEmail || appleMode;
      webPayment.disabled = busy;
    }
    if (wechatTxField)
      wechatTxField.hidden = !(allowTxRecovery && showWechatTx);
    if (wechatTxInput)
      wechatTxInput.readOnly = busy;
    send.textContent = seconds ? t("resendPhoneCode", { seconds }) : t(codeSent ? "resendPhoneCodeNow" : "sendPhoneCode");
    send.disabled = busy || seconds > 0;
    const home = codeSent || seconds > 0 ? codeField : emailRow;
    if (send.parentElement !== home) {
      const focused = document.activeElement === send;
      home.append(send);
      if (focused && !send.disabled)
        send.focus();
    }
    submit.disabled = busy;
    cancel.disabled = verifying;
    phone.readOnly = code.readOnly = busy;
    status.hidden = !message;
    if (message) {
      status.textContent = t(message.key);
      status.dataset.state = message.state;
    }
    if (form.isConnected && seconds)
      timer = window.setTimeout(render, 1e3);
  }
  function refreshLanguage() {
    applyI18n(form);
    cancel.setAttribute("aria-label", t("close"));
    render();
  }
  function close(restoreFocus = false) {
    if (!form.isConnected)
      return;
    request++;
    form.remove();
    form.reset();
    window.clearTimeout(timer);
    busy = false;
    verifying = false;
    forPurchase = false;
    forBindEmail = false;
    showWechatTx = false;
    if (wechatTxInput)
      wechatTxInput.value = "";
    codeSent = false;
    onVerified = void 0;
    lastAutoSubmitted = "";
    lastNotProKey = "";
    message = void 0;
    if (restoreFocus)
      trigger?.focus();
    trigger = void 0;
  }
  function failure(reason, isVerify) {
    if (reason === "rateLimited")
      retryAt = Date.now() + 6e4;
    message = {
      key: reason === "rateLimited" ? "phoneRateLimited" : reason === "unavailable" ? isVerify ? "phoneSignInUnfinished" : "phoneSignInUnavailable" : reason === "orderNotFound" ? "wechatTxNotFound" : reason === "orderAlreadyLinked" ? "wechatTxAlreadyLinked" : reason === "notPro" ? appleMode ? "applePhoneNotPro" : "phoneNotPro" : isVerify ? "phoneCodeInvalid" : "phoneInvalid",
      state: reason === "notPro" ? "info" : "error"
    };
  }
  function isValidEmailAddress(email) {
    const at = email.indexOf("@");
    if (email.length > 254 || at < 1 || at > 64 || email.indexOf("@", at + 1) !== -1 || /[\s"]/.test(email)) {
      return false;
    }
    const local = email.slice(0, at);
    if (local.startsWith(".") || local.endsWith(".") || local.includes(".."))
      return false;
    const domain = email.slice(at + 1);
    if (domain.length < 4 || domain.length > 253)
      return false;
    const labels = domain.split(".");
    if (labels.length < 2 || !labels.every((l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l)))
      return false;
    const tld = labels[labels.length - 1];
    return /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$/.test(tld);
  }
  function normalizedPhone(silent = false) {
    const raw = phone.value.normalize("NFKC").trim();
    if (raw.includes("@")) {
      const email = raw.toLowerCase();
      if (isValidEmailAddress(email))
        return email;
      if (!silent) {
        failure("invalid", false);
        render();
        phone.focus();
      }
      return;
    }
    if (hasDomesticWechat?.() !== false) {
      const number = raw.replace(/[\s\-–‑]/g, "").replace(/^(?:\+86|0086|86(?=1\d{10}$))/, "");
      if (/^1[3-9]\d{9}$/.test(number))
        return number;
    }
    if (!silent) {
      failure("invalid", false);
      render();
      phone.focus();
    }
  }
  async function verifyCode(silentPhoneCheck = false) {
    if (busy)
      return;
    const number = normalizedPhone(silentPhoneCheck);
    if (!number)
      return;
    const digits = code.value.replace(/\D+/g, "").slice(0, 6);
    if (digits.length !== 6) {
      if (!silentPhoneCheck) {
        failure("invalid", true);
        render();
        code.focus();
      }
      return;
    }
    const rawWxTx = showWechatTx && wechatTxInput ? wechatTxInput.value.replace(/\s+/g, "") : "";
    if (showWechatTx && rawWxTx && (rawWxTx.length < 8 || !/^[A-Za-z0-9_:-]+$/.test(rawWxTx))) {
      if (!silentPhoneCheck) {
        message = { key: "wechatTxInvalid", state: "error" };
        render();
        wechatTxInput?.focus();
      }
      return;
    }
    const key = `${number}:${digits}:${rawWxTx}`;
    if (!silentPhoneCheck && key === lastNotProKey) {
      failure("notPro", true);
      render();
      return;
    }
    const id = ++request;
    busy = verifying = true;
    message = void 0;
    render();
    const result = await api.verify(number, digits, rawWxTx || void 0).catch(() => ({ ok: false, reason: "unavailable" }));
    if (id !== request)
      return;
    busy = verifying = false;
    if (result.ok) {
      lastNotProKey = "";
      const nextCallback = onVerified;
      close();
      onSignedIn(result.value);
      nextCallback?.(result.value);
      return;
    }
    lastNotProKey = result.reason === "notPro" ? key : "";
    failure(result.reason, true);
    render();
    if (result.reason !== "notPro")
      code.select();
  }
  send.addEventListener("click", async () => {
    const number = normalizedPhone();
    if (!number || busy || Date.now() < retryAt)
      return;
    const id = ++request;
    busy = true;
    lastAutoSubmitted = "";
    lastNotProKey = "";
    message = void 0;
    render();
    const result = await api.send(number).catch(() => ({ ok: false, reason: "unavailable" }));
    if (result.ok || result.reason === "rateLimited")
      retryAt = Date.now() + 6e4;
    if (id !== request)
      return;
    busy = false;
    if (result.ok) {
      codeSent = true;
      const useMagicHint = magicLinkMode && !forPurchase && !forBindEmail && number.includes("@");
      message = { key: useMagicHint ? "phoneCodeSentMagic" : "phoneCodeSent", state: "" };
      code.focus();
    } else {
      failure(result.reason, false);
    }
    render();
  });
  form.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.isComposing || event.keyCode === 229)) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void verifyCode(false);
  });
  submit.addEventListener("click", (event) => {
    event.preventDefault();
    void verifyCode(false);
  });
  phone.addEventListener("input", () => {
    lastAutoSubmitted = "";
  });
  code.addEventListener("input", () => {
    const digits = code.value.replace(/\D+/g, "").slice(0, 6);
    if (code.value !== digits)
      code.value = digits;
    if (digits.length < 6) {
      lastAutoSubmitted = "";
      return;
    }
    const key = `${phone.value.trim()}:${digits}`;
    const wxReady = !showWechatTx || Boolean(wechatTxInput && wechatTxInput.value.trim().length >= 8);
    if (digits.length === 6 && !busy && wxReady && key !== lastAutoSubmitted && normalizedPhone(true)) {
      lastAutoSubmitted = key;
      void verifyCode(true);
    }
  });
  webPayment?.addEventListener("click", () => {
    if (!busy)
      onWebPayment?.();
  });
  toggleWechatTx?.addEventListener("click", () => {
    if (busy)
      return;
    showWechatTx = !showWechatTx;
    lastAutoSubmitted = "";
    message = void 0;
    render();
    if (showWechatTx)
      wechatTxInput?.focus();
  });
  wechatTxInput?.addEventListener("input", () => {
    lastAutoSubmitted = "";
  });
  cancel.addEventListener("click", () => close(true));
  return {
    /** Shows the form in `slot`; `prefill` is the address last used on this computer, ready to send a code to. */
    open(slot, button, options) {
      close();
      trigger = button;
      cancel.hidden = options?.closable === false;
      forPurchase = Boolean(options?.forPurchase);
      forBindEmail = Boolean(options?.forBindEmail);
      onVerified = options?.onVerified;
      if (options?.prefill)
        phone.value = options.prefill;
      slot.append(form);
      refreshLanguage();
      (options?.prefill && !send.disabled ? send : phone).focus({ preventScroll: options?.closable === false });
    },
    close,
    isOpen: () => form.isConnected,
    /** False for the paywall's form, which has no cancel button of its own: it goes when the dialog around it is closed. */
    isClosable: () => !cancel.hidden,
    isVerifying: () => verifying
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/card-form.js
var SESSION = /^https:\/\/(?:test\.)?checkout\.dodopayments\.com\/session\/cks_[A-Za-z0-9_-]+$/;
var RESIZE = "[dodo-iframe-resize]";
var SILENT_MS = 15e3;
var SLOW_MS = 6e4;
function pageCanHoldForm() {
  const above = Array.from(window.location.ancestorOrigins ?? []);
  const own = window.location.protocol;
  if (!/^https?:$/.test(own) && !(/^(?:about|blob|data):$/.test(own) && above.length > 0))
    return false;
  return above.every((origin) => /^https?:\/\//.test(origin));
}
var canHoldCardForm = pageCanHoldForm;
var canEmbedCardForm = (url) => SESSION.test(url) && pageCanHoldForm();
function mountCardForm(slot, url, title, onEvent) {
  const address = new URL(url);
  const origin = address.origin;
  address.pathname = `/inline${address.pathname}`;
  address.searchParams.set("manualRedirect", "true");
  const frame = document.createElement("iframe");
  frame.className = "card-pay-frame";
  frame.title = title;
  frame.referrerPolicy = "no-referrer";
  frame.allow = "payment *";
  frame.setAttribute("sandbox", "allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation");
  let heard = false;
  let alive = false;
  const giveUp = () => {
    if (!heard)
      onEvent({ type: "unavailable" });
  };
  let silent = window.setTimeout(giveUp, SILENT_MS);
  const ping = () => frame.contentWindow?.postMessage({ kind: RESIZE, type: "parent-ping" }, origin);
  const onMessage = (event) => {
    if (event.origin !== origin || event.source !== frame.contentWindow)
      return;
    const data = event.data;
    if (!data || typeof data !== "object")
      return;
    if (data.kind === RESIZE) {
      if (!alive) {
        alive = true;
        window.clearTimeout(silent);
        silent = window.setTimeout(giveUp, SLOW_MS);
        onEvent({ type: "loading" });
      }
      if (data.type === "child-ready")
        frame.contentWindow?.postMessage({ kind: RESIZE, type: "parent-ack" }, origin);
      if (data.type === "size" && Number.isFinite(data.height)) {
        const h = Math.ceil(data.height);
        frame.style.height = `${Math.min(2400, Math.max(240, h))}px`;
        if (!heard && h >= 260) {
          heard = true;
          window.clearTimeout(silent);
          onEvent({ type: "ready" });
        }
      }
      return;
    }
    const message = data.data?.message ?? {};
    if (data.event_type === "checkout.form_ready") {
      heard = true;
      onEvent({ type: "ready" });
    } else if (data.event_type === "checkout.status" && message.status === "succeeded") {
      onEvent({ type: "paid" });
    } else if (data.event_type === "checkout.redirect_requested" || data.event_type === "checkout.redirect") {
      const to = message.redirect_to;
      if (typeof to === "string" && /^https:\/\//i.test(to))
        onEvent({ type: "bank", url: to });
    } else if (data.event_type === "checkout.link_expired") {
      onEvent({ type: "expired" });
    }
  };
  const onBlocked = (event) => {
    if (!/^(?:frame-src|child-src|default-src)$/.test(event.effectiveDirective) || !event.blockedURI.startsWith(origin))
      return;
    remove();
    onEvent({ type: "unavailable" });
  };
  function remove() {
    window.clearTimeout(silent);
    window.removeEventListener("message", onMessage);
    document.removeEventListener("securitypolicyviolation", onBlocked);
    frame.remove();
  }
  window.addEventListener("message", onMessage);
  document.addEventListener("securitypolicyviolation", onBlocked);
  frame.addEventListener("load", ping);
  frame.src = address.href;
  slot.append(frame);
  return remove;
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/wechat-pay.js
function formatMoney(symbol, minor) {
  if (!Number.isFinite(minor) || minor <= 0)
    return `${symbol}0`;
  const rounded = Math.round(minor);
  const cents = rounded % 100;
  return `${symbol}${Math.floor(rounded / 100)}${cents ? "." + String(cents).padStart(2, "0").replace(/0+$/, "") : ""}`;
}
function formatRmb(fen) {
  return formatMoney("\xA5", fen);
}
function formatUsd(cents, tag) {
  if (!/^(?:zh-CN|en)\b/.test(tag))
    return new Intl.NumberFormat(tag, { style: "currency", currency: "USD" }).format(cents / 100);
  return formatMoney("$", cents);
}
function createWechatPay(ui, orderPro, checkLicense, getAccount, onPaid, openCardUrl, startBuy, onSwitchToSignIn, track) {
  const { t, applyI18n, locale } = ui;
  const dateTag = ui.dateTag ?? (() => locale() === "zh" ? "zh-CN" : "en-US");
  const template = document.querySelector("#wechat-pay-template");
  const view = template.content.firstElementChild.cloneNode(true);
  const titleEl = view.querySelector("#wechat-pay-title");
  const subEl = view.querySelector(".wechat-pay-sub");
  const accountEl = view.querySelector("#wechat-pay-account");
  const amountEl = view.querySelector("#wechat-pay-amount");
  const qrStage = view.querySelector("#wechat-pay-stage");
  const qrImg = view.querySelector("#wechat-pay-qr");
  const expiredBox = view.querySelector("#wechat-pay-expired");
  const refreshBtn = view.querySelector("#refresh-wechat-pay");
  const cardStage = view.querySelector("#card-pay-stage");
  const cardBtn = view.querySelector("#card-pay-btn");
  const cardForm = view.querySelector("#card-pay-form");
  const cardLoading = view.querySelector("#card-pay-loading");
  const expiresEl = view.querySelector("#wechat-pay-expires");
  const productLabelEl = view.querySelector('[data-i18n="wechatPayProduct"]');
  const noteEl = view.querySelector(".wechat-pay-note");
  const expiredLabelEl = view.querySelector('[data-i18n="wechatPayExpired"]');
  const switchBtn = view.querySelector("#wechat-pay-switch");
  const signInLinkBtn = view.querySelector("#wechat-pay-sign-in");
  const closeBtn = view.querySelector("#close-wechat-pay");
  let current;
  let payLocale;
  let trigger;
  let pollTimer = 0;
  let expiryTimer = 0;
  let session = 0;
  let refreshing = false;
  let cardStep = "browser";
  let bankUrl = "";
  let onParkedExpired;
  let pressedAt = 0;
  function countCardOutcome() {
    if (!pressedAt || parked)
      return;
    if (cardStep === "ready") {
      track?.(Date.now() - pressedAt <= 3e3 ? "card_form_ready_fast" : "card_form_ready_slow");
      track?.("checkout_shown");
    } else if (cardStep === "browser")
      track?.("card_form_fallback");
    else
      return;
    pressedAt = 0;
  }
  let removeForm;
  let parked = false;
  const PARKED_STYLE = "height:1px;min-height:0;margin:0;padding:0;border:0;overflow:hidden;opacity:0;pointer-events:none";
  function unpark() {
    parked = false;
    view.classList.replace("wechat-pay-parked", "wechat-pay");
    view.removeAttribute("style");
    view.inert = false;
    view.removeAttribute("aria-hidden");
  }
  let formGeneration = 0;
  function dropForm() {
    formGeneration++;
    delete view.dataset.alive;
    removeForm?.();
    removeForm = void 0;
  }
  function showCardForm(url) {
    dropForm();
    bankUrl = "";
    if (!canEmbedCardForm(url)) {
      cardStep = "browser";
      return;
    }
    cardStep = "loading";
    const id = formGeneration;
    removeForm = mountCardForm(cardForm, url, t("cardPayTitle"), (event) => {
      if (id !== formGeneration || cardStep === "paid")
        return;
      if (event.type === "loading") {
        view.dataset.alive = "true";
        if (cardStep === "browser" && !parked) {
          cardStep = "loading";
          render();
          scheduleTimers();
        }
        return;
      }
      if (event.type === "expired") {
        const expire = parked ? onParkedExpired : void 0;
        const wasParked = parked;
        close();
        if (wasParked)
          expire?.();
        else
          startBuy?.();
        return;
      }
      if (cardStep === "bank" && event.type !== "paid" && event.type !== "bank")
        return;
      if (event.type === "bank" && parked)
        return;
      if (event.type === "bank") {
        bankUrl = event.url;
        openCardUrl(bankUrl);
      }
      cardStep = event.type === "paid" ? "paid" : event.type === "bank" ? "bank" : event.type === "ready" ? "ready" : "browser";
      if (parked) {
        if (cardStep === "browser")
          cardStep = "loading";
        return;
      }
      countCardOutcome();
      render();
      scheduleTimers();
    });
  }
  let raisedPanel;
  let qrCounted = false;
  let exposure;
  let layout;
  function stopQr() {
    exposure?.disconnect();
    exposure = void 0;
    layout?.disconnect();
    layout = void 0;
    document.removeEventListener("visibilitychange", observeQr);
    raisedPanel?.removeAttribute("popover");
    raisedPanel = void 0;
  }
  function qrReady() {
    return current && current.mode !== "card" && !qrCounted && !document.hidden && qrImg.isConnected && qrImg.complete && qrImg.naturalWidth > 0 && expiredBox.hidden && !isExpired(current);
  }
  function observeQr() {
    exposure?.disconnect();
    exposure = void 0;
    if (!qrReady() || !window.IntersectionObserver)
      return;
    const observer = new window.IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (observer !== exposure || !qrReady() || !entry.isIntersecting || entry.intersectionRatio < 0.999 || qrImg.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false)
        return;
      const { left, top, width, height } = entry.boundingClientRect;
      if (!width || !height || document.elementFromPoint(left + width / 2, top + height / 2) !== qrImg)
        return;
      qrCounted = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", observeQr);
      track?.("checkout_shown");
    }, { threshold: 0.999 });
    exposure = observer;
    observer.observe(qrImg);
  }
  qrImg.addEventListener("load", observeQr);
  function presentQr() {
    const panel = view.closest("#account-panel, .upgrade-card");
    if (!panel)
      return;
    if (panel.id === "account-panel" && panel.showPopover) {
      panel.popover = "manual";
      panel.showPopover();
      raisedPanel = panel;
    }
    panel.scrollTop = 0;
    if (window.ResizeObserver) {
      layout = new window.ResizeObserver(() => {
        if (!view.isConnected || current?.mode === "card")
          return;
        const box = panel.getBoundingClientRect();
        const code = qrStage.getBoundingClientRect();
        if (code.top < box.top || code.bottom > box.bottom) {
          panel.scrollTop += (code.top + code.bottom - box.top - box.bottom) / 2;
        }
      });
      layout.observe(panel);
      layout.observe(view);
    }
    document.addEventListener("visibilitychange", observeQr);
  }
  function render() {
    if (!current)
      return;
    const isCard = current.mode === "card";
    const activeLoc = isCard ? "en" : "zh";
    const tPay = (key, vars) => ui.tLocale && locale() !== activeLoc ? ui.tLocale(activeLoc, key, vars) : t(key, vars);
    const enteringQr = !isCard && view.dataset.mode !== "qr";
    if (isCard && view.dataset.mode === "qr")
      stopQr();
    view.dataset.mode = isCard ? "card" : "qr";
    titleEl.textContent = tPay(isCard ? "cardPayTitle" : "wechatPayTitle");
    subEl.textContent = tPay(isCard ? "cardPaySub" : "wechatPaySub");
    if (productLabelEl)
      productLabelEl.textContent = tPay("wechatPayProduct");
    if (noteEl) {
      let noteText2 = tPay("wechatPayNote");
      if (current.mode !== "card" && current.amountFen > 0) {
        const livePrice = formatRmb(current.amountFen);
        const staticTag = ui.tLocale ? ui.tLocale("zh", "proPriceTag") : tPay("proPriceTag");
        const staticPrice = /^¥\d+(?:\.\d+)?/.exec(staticTag.trim())?.[0];
        if (staticPrice && staticPrice !== livePrice)
          noteText2 = noteText2.replace(staticPrice, livePrice);
      }
      noteEl.textContent = noteText2;
    }
    if (expiredLabelEl)
      expiredLabelEl.textContent = tPay("wechatPayExpired");
    refreshBtn.textContent = tPay("wechatPayRefresh");
    const account = getAccount();
    accountEl.hidden = !account;
    if (account)
      accountEl.textContent = tPay("wechatPayAccount", { account });
    if (signInLinkBtn) {
      signInLinkBtn.hidden = isCard || Boolean(account) || !onSwitchToSignIn;
      signInLinkBtn.textContent = tPay("wechatPayExistingSignIn");
    }
    if (switchBtn) {
      const canWechat = Boolean(ui.hasDomesticWechat?.());
      const canCard = ui.cardAmountCents > 0;
      const offerSwitch = isCard ? canWechat : canCard;
      switchBtn.hidden = !offerSwitch;
      switchBtn.disabled = refreshing;
      if (offerSwitch) {
        const targetPrice = isCard ? ui.tLocale ? ui.tLocale("zh", "proPriceTag") : "" : ui.tLocale ? ui.tLocale("en", "proPriceTag") : formatUsd(ui.cardAmountCents, "en-US");
        const zh = locale() === "zh";
        const price = String(targetPrice).replace(/\s*·\s*One year$/i, zh ? " / \u5E74" : " \xB7 One year").replace(/\/ (?:year|年)$/, zh ? "/ \u5E74" : "/ year").replace(/\/ (?:month|月)$/, zh ? "/ \u6708" : "/ month");
        switchBtn.textContent = t(isCard ? "wechatPaySwitchToQr" : "wechatPaySwitchToCard", { price });
      }
    }
    if (current.mode === "card") {
      const cardTag = locale() === "zh" ? "en-US" : dateTag();
      amountEl.textContent = formatUsd(current.amountCents ?? ui.cardAmountCents, cardTag);
      qrStage.hidden = true;
      cardStage.hidden = false;
      view.dataset.step = cardStep;
      cardLoading.hidden = cardStep !== "loading";
      cardLoading.textContent = tPay("cardPayLoading");
      const main = cardStep === "browser" || cardStep === "bank";
      cardBtn.className = main ? "buy" : "link-btn card-pay-link";
      cardBtn.hidden = cardStep === "paid";
      cardBtn.textContent = tPay(cardStep === "bank" ? "cardPayBank" : main ? "cardPayBtn" : "cardPayBrowser");
      cardForm.hidden = cardStep === "bank" || cardStep === "paid";
      expiresEl.textContent = tPay(cardStep === "paid" ? "cardPayConfirming" : cardStep === "bank" ? "cardPayBankWaiting" : "cardPayWaiting");
      return;
    }
    amountEl.textContent = formatRmb(current.amountFen);
    qrStage.hidden = false;
    cardStage.hidden = true;
    if (qrImg.getAttribute("src") !== current.qr)
      qrImg.src = current.qr;
    const expiryMs = current.expiresAt ? Date.parse(current.expiresAt) : NaN;
    const isExpired2 = Number.isFinite(expiryMs) && expiryMs <= Date.now();
    expiredBox.hidden = !isExpired2;
    if (enteringQr)
      presentQr();
    observeQr();
    refreshBtn.disabled = refreshing;
    if (isExpired2) {
      expiresEl.textContent = tPay("wechatPayExpired");
    } else if (Number.isFinite(expiryMs)) {
      const time = new Intl.DateTimeFormat(locale() === "zh" ? dateTag() : "zh-CN", {
        hour: "2-digit",
        minute: "2-digit"
      }).format(expiryMs);
      expiresEl.textContent = tPay("wechatPayWaiting", { time });
    } else {
      expiresEl.textContent = tPay("wechatPayWaitingSimple");
    }
  }
  function isExpired(data) {
    const expiryMs = data.mode !== "card" && data.expiresAt ? Date.parse(data.expiresAt) : NaN;
    return Number.isFinite(expiryMs) && expiryMs <= Date.now();
  }
  function scheduleTimers() {
    window.clearTimeout(pollTimer);
    window.clearTimeout(expiryTimer);
    if (!view.isConnected || !current)
      return;
    const id = session;
    if (current.mode !== "card") {
      const expiryMs = current.expiresAt ? Date.parse(current.expiresAt) : NaN;
      if (Number.isFinite(expiryMs)) {
        const remain = expiryMs - Date.now();
        if (remain <= 0) {
          render();
          return;
        }
        expiryTimer = window.setTimeout(() => {
          if (id === session)
            render();
        }, remain + 50);
      }
    }
    pollTimer = window.setTimeout(async () => {
      if (id !== session || !view.isConnected || !current)
        return;
      try {
        const next = await checkLicense();
        if (id !== session || !view.isConnected)
          return;
        if (next.pro) {
          close();
          onPaid(next);
          return;
        }
        if (current.mode !== "card" && !isExpired(current)) {
          const res = await orderPro(payLocale);
          if (id !== session || !view.isConnected)
            return;
          if (res.status === "active") {
            close();
            onPaid(res.state);
            return;
          }
          if (res.status === "qr" && (payLocale === "zh" || locale() === "zh")) {
            current = { mode: "qr", ...res };
            render();
          }
        }
      } catch {
      }
      if (id === session && view.isConnected)
        scheduleTimers();
    }, cardStep === "paid" && current.mode === "card" ? 1e3 : 2500);
  }
  function refreshLanguage() {
    applyI18n(view);
    closeBtn.setAttribute("aria-label", t("close"));
    render();
  }
  function close(restoreFocus = false) {
    stopQr();
    qrCounted = false;
    delete view.dataset.mode;
    if (!view.isConnected)
      return;
    session++;
    window.clearTimeout(pollTimer);
    window.clearTimeout(expiryTimer);
    dropForm();
    view.remove();
    if (parked)
      unpark();
    onParkedExpired = void 0;
    pressedAt = 0;
    current = void 0;
    payLocale = void 0;
    refreshing = false;
    if (restoreFocus && trigger?.getClientRects().length)
      trigger.focus();
    trigger = void 0;
  }
  refreshBtn.addEventListener("click", async () => {
    if (refreshing)
      return;
    const id = ++session;
    refreshing = true;
    render();
    try {
      const res = await orderPro(payLocale);
      if (id !== session || !view.isConnected)
        return;
      if (res.status === "active") {
        close();
        onPaid(res.state);
        return;
      }
      if (res.status === "qr" && (payLocale === "zh" || locale() === "zh"))
        current = { mode: "qr", ...res };
      else if (res.status === "needsPhone" || res.status === "redirect") {
        const override = payLocale;
        close();
        startBuy?.(override);
        return;
      }
    } catch {
    } finally {
      if (id === session) {
        refreshing = false;
        render();
        scheduleTimers();
      }
    }
  });
  cardBtn.addEventListener("click", () => {
    if (current?.mode === "card") {
      track?.(cardStep === "bank" ? "card_bank_retry" : "card_external_open");
      openCardUrl(cardStep === "bank" ? bankUrl : current.url);
    }
  });
  switchBtn?.addEventListener("click", async () => {
    if (refreshing || !current)
      return;
    const targetLocale = current.mode === "card" ? "zh" : "en";
    const id = ++session;
    refreshing = true;
    render();
    try {
      const res = await orderPro(targetLocale);
      if (id !== session || !view.isConnected)
        return;
      if (res.status === "active") {
        close();
        onPaid(res.state);
        return;
      }
      if (targetLocale === "zh" && res.status === "qr") {
        dropForm();
        pressedAt = 0;
        payLocale = "zh";
        current = { mode: "qr", ...res };
        track?.("pay_switch_wechat");
      } else if (targetLocale === "en" && res.status === "redirect") {
        payLocale = "en";
        current = { mode: "card", url: res.url, amountCents: ui.cardAmountCents };
        pressedAt = canEmbedCardForm(res.url) ? Date.now() : 0;
        showCardForm(res.url);
        if (cardStep === "browser") {
          track?.("card_external_open");
          openCardUrl(res.url);
        }
        track?.("pay_switch_card");
      } else if (res.status === "needsPhone") {
        close();
        startBuy?.(targetLocale);
        return;
      }
    } catch {
    } finally {
      if (id === session) {
        refreshing = false;
        render();
        scheduleTimers();
      }
    }
  });
  signInLinkBtn?.addEventListener("click", () => {
    close();
    onSwitchToSignIn?.();
  });
  closeBtn.addEventListener("click", () => close(true));
  return {
    open(slot, button, data) {
      if (parked && data.mode === "card" && current?.mode === "card" && current.url === data.url && view.parentElement === slot) {
        const silent = !view.dataset.alive && cardStep !== "ready";
        unpark();
        onParkedExpired = void 0;
        trigger = button;
        current = data;
        pressedAt = Date.now();
        if (silent)
          showCardForm(data.url);
        countCardOutcome();
        refreshLanguage();
        scheduleTimers();
        closeBtn.focus();
        return;
      }
      close();
      session++;
      trigger = button;
      current = data;
      if (data.mode === "qr" && ui.cardAmountCents === 0 && ui.hasDomesticWechat?.())
        payLocale = "zh";
      slot.append(view);
      if (data.mode === "card") {
        pressedAt = canEmbedCardForm(data.url) ? Date.now() : 0;
        showCardForm(data.url);
        if (cardStep === "browser") {
          track?.("card_external_open");
          openCardUrl(data.url);
        }
      }
      refreshLanguage();
      scheduleTimers();
      (data.mode === "card" && cardStep === "browser" ? cardBtn : closeBtn).focus();
    },
    close,
    /**
     * Puts the card form of an order made before the buy button is pressed into `slot`, out of sight, so that it
     * loads while the person reads (payment providers advise the same for their scripts: load on view, not on
     * click). `open` with the same address in the same slot then only uncovers it. `onExpired`: the order ended
     * while waiting. Does nothing while a payment view is open, or for an address that cannot be shown here.
     */
    park(slot, data, onExpired) {
      if (view.isConnected && !parked)
        return;
      if (parked && current?.mode === "card" && current.url === data.url && view.parentElement === slot)
        return;
      if (!canEmbedCardForm(data.url))
        return;
      close();
      session++;
      parked = true;
      onParkedExpired = onExpired;
      current = data;
      view.classList.replace("wechat-pay", "wechat-pay-parked");
      view.style.cssText = PARKED_STYLE;
      view.inert = true;
      view.setAttribute("aria-hidden", "true");
      slot.append(view);
      showCardForm(data.url);
      render();
    },
    refreshLanguage,
    isOpen: () => view.isConnected && !parked
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/pro.js
var $ = (sel) => document.querySelector(sel);
var bundlePage = (app, locale) => app === "inkmap" ? `https://www.zhiyuanv.com/${locale === "en" ? "en/" : ""}inkmap.html` : app === "noterecall" ? `https://www.zhiyuanv.com/${locale === "en" ? "en/" : ""}notehandoff.html` : `https://www.zhiyuanv.com/software.html${locale === "en" ? "?lang=en" : ""}`;
async function createPro(host, ui, showToast2, options = {}) {
  const { t, locale } = ui;
  const dateTag = () => ui.dateTag?.() ?? (locale() === "zh" ? "zh-CN" : "en-US");
  const FEATURES2 = [.../* @__PURE__ */ new Set([...ui.topFeatures ?? [], ...ui.features])];
  let state = { pro: false };
  const counted = /* @__PURE__ */ new Set();
  function countOnce(event) {
    if (counted.has(event))
      return;
    counted.add(event);
    host.track?.(event);
  }
  let licenseKnown = false;
  const listeners = [];
  let expiryTimer = 0;
  let disposed = false;
  const cleanups = [];
  function listen(target, type, handler, capture = false) {
    target.addEventListener(type, handler, capture);
    cleanups.push(() => target.removeEventListener(type, handler, capture));
  }
  const toast = (text2) => {
    if (!disposed)
      showToast2?.(text2);
  };
  const proBtn = $("#pro");
  const account = $("#account");
  const panel = $("#account-panel");
  const badge = $("#account-badge");
  const accountHeading = $("#account-heading");
  const accountText = $("#account-text");
  const planStatus = $("#account-plan-status");
  const planTitle = $("#account-plan-title");
  const planDetail = $("#account-plan-detail");
  const accountUsage = document.querySelector("#account-usage");
  const accountPerks = $("#account-perks");
  const accountActions = $("#account-actions");
  const accountMsg = $("#account-message");
  const accountBindEmail = document.querySelector("#account-bind-email");
  const accountBuy = $("#account-buy");
  const accountProductPage = document.querySelector("#account-product-page");
  const accountBuyBundle = document.querySelector("#account-buy-bundle");
  const accountRestoreApple = document.querySelector("#account-restore-apple");
  const signIn = $("#account-sign-in");
  const switchAccount = $("#switch-account");
  const signOutBtn = $("#sign-out");
  const cancelRenewalBtn = document.querySelector("#cancel-renewal");
  const cancelRenewalText = document.querySelector("#cancel-renewal-text");
  const dialog = $("#upgrade");
  const toolbar = $("#bar");
  const card = dialog.querySelector(".upgrade-card");
  const proPill = dialog.querySelector(".pro-pill");
  const checkoutMsg = $("#checkout-msg");
  const buy = $("#buy-pro");
  const upgradeProductPage = document.querySelector("#upgrade-product-page");
  const promoSlot = card.querySelector(".upgrade-promo");
  let clearPromo;
  cleanups.push(() => clearPromo?.());
  const buyBundle = document.querySelector("#buy-bundle");
  if (ui.bundleApp === "inkmap" || ui.bundleApp === "noterecall") {
    for (const card2 of [accountBuyBundle, buyBundle])
      card2?.querySelector(".bundle-card-icon")?.replaceWith(productIcon({ app: ui.bundleApp, title: "", body: "" }));
  }
  const restoreApple = document.querySelector("#restore-apple");
  const upgradeSignIn = $("#upgrade-sign-in");
  const upgradeActions = $("#upgrade-account-actions");
  const upgradeAccount = $("#upgrade-account");
  const upgradeSwitch = $("#upgrade-switch-account");
  const upgradeSignOut = $("#upgrade-sign-out");
  const upgradeFallbackWrap = document.querySelector("#upgrade-fallback-wrap");
  const upgradeFallbackBtn = document.querySelector("#upgrade-fallback-btn");
  const trialStatus = $("#trial-status");
  const expiredMessage = $("#trial-expired-message");
  const upgradeUsage = document.querySelector("#upgrade-usage");
  const closeButton = $(".upgrade-close");
  const list2 = $(".upgrade-features");
  const isApple = host.capabilities.account === "apple";
  const canBuy = host.capabilities.account === "purchase" || isApple;
  const canSignIn = host.capabilities.account !== "none";
  if (canBuy && !isApple && host.capabilities.promo !== "none" && host.moreTools && host.promoEvent) {
    cleanups.push(mountPaidCatalog(panel, {
      moreTools: () => host.moreTools(),
      promoEvent: (...args) => host.promoEvent(...args),
      openExternalUrl(url) {
        if (host.openExternalUrl)
          host.openExternalUrl(url);
        else
          window.open(url, "_blank", "noopener,noreferrer");
      }
    }));
  }
  if (!isApple && host.capabilities.promo !== "none" && host.promoPreference) {
    const label2 = document.createElement("label");
    label2.className = "account-promo-pref";
    const caption = document.createElement("span");
    const select = document.createElement("select");
    label2.append(caption, select);
    label2.hidden = true;
    const feedback = panel.querySelector("#account-feedback-bar");
    if (feedback)
      feedback.before(label2);
    else
      panel.append(label2);
    let sequence = 0;
    const load = async () => {
      if (panel.hidden)
        return;
      const turn = ++sequence;
      const value = await host.promoPreference().catch(() => void 0);
      if (turn !== sequence || !value)
        return;
      const zh = locale() === "zh";
      caption.textContent = zh ? "\u672C\u673A\u63D2\u4EF6\u63A8\u8350" : "Recommendations on this device";
      select.replaceChildren();
      const choices = zh ? ["\u4E2A\u6027\u5316\u63A8\u8350", "\u901A\u7528\u63A8\u8350", "\u5173\u95ED\u63A8\u8350"] : ["Personalized", "Standard", "Off"];
      ["personal", "standard", "off"].forEach((id, i) => {
        const option = document.createElement("option");
        option.value = id;
        option.textContent = choices[i];
        select.append(option);
      });
      select.value = value;
      label2.hidden = false;
    };
    select.onchange = async () => {
      select.disabled = true;
      try {
        const saved = await host.promoPreference(select.value);
        select.value = saved;
        panel.dataset.promoPref = saved;
      } catch {
        await load();
      } finally {
        select.disabled = false;
      }
    };
    const watch = new window.MutationObserver(() => void load());
    watch.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    void load();
    cleanups.push(() => {
      sequence++;
      watch.disconnect();
      label2.remove();
    });
  }
  const wechatOnly = () => ui.cardAmountCents === 0 && ui.hasDomesticWechat?.() === true;
  const isFreeProduct = () => ui.freeProduct?.() === true;
  const topFeatures = canBuy ? ui.topFeatures?.length ? ui.topFeatures : ui.features.slice(0, 4) : void 0;
  let allFeatures = false;
  let askedFeature;
  const priceTag = document.createElement("p");
  const assure = document.createElement("p");
  const moreFeatures = document.createElement("button");
  let applePrice = ui.applePrice?.[locale()] ?? "";
  const syncPurchase = document.createElement("button");
  syncPurchase.id = "account-sync-purchase";
  syncPurchase.type = "button";
  syncPurchase.className = "account-menu-item";
  syncPurchase.hidden = true;
  if (canSignIn && canBuy && !isApple && host.phoneSignIn)
    signIn.after(syncPurchase);
  listen(syncPurchase, "click", () => {
    if (syncPurchase.hidden || busy || signedIn() || phoneSignIn?.isVerifying())
      return;
    host.track?.("web_sync_click");
    void checkout("restore", accountMsg);
  });
  cleanups.push(() => syncPurchase.remove());
  const actions = [
    syncPurchase,
    accountBuy,
    ...accountBindEmail ? [accountBindEmail] : [],
    signIn,
    switchAccount,
    signOutBtn,
    ...cancelRenewalBtn ? [cancelRenewalBtn] : [],
    buy,
    upgradeSignIn,
    upgradeSwitch,
    upgradeSignOut,
    ...accountRestoreApple ? [accountRestoreApple] : [],
    ...restoreApple ? [restoreApple] : []
  ];
  let busy = false;
  let upgradeTrigger = null;
  let offered = false;
  const lockedOpen = () => !hasAccess(state) && options.canClose?.() === false;
  const signedIn = () => Boolean(state.connected || state.account || !isApple && state.pro);
  const focusAction = () => [buy, upgradeSignIn, upgradeSwitch].find((button) => button.getClientRects().length && !button.disabled) ?? card;
  const phoneSignIn = host.phoneSignIn && createPhoneSignIn(ui, host.phoneSignIn, (next) => {
    licenseKnown = true;
    setState(next);
    if (!panel.hidden)
      proBtn.focus();
    else if (!dialog.hidden)
      focusAction().focus();
  }, !canBuy, isApple, canSignIn ? () => void checkout("restore", $("#account-phone-slot").childElementCount ? accountMsg : checkoutMsg) : void 0);
  let lastPayment;
  const wechatPay = host.orderPro && createWechatPay(ui, (localeOverride) => host.orderPro(localeOverride ? { locale: localeOverride } : void 0), () => host.license(), () => state.account, (next) => {
    licenseKnown = true;
    setState(next);
  }, (url) => {
    if (host.openExternalUrl)
      host.openExternalUrl(url);
    else
      window.open(url, "_blank", "noopener,noreferrer");
  }, (localeOverride) => {
    if (lastPayment)
      void startBuy(lastPayment.button, lastPayment.slot, lastPayment.message, false, localeOverride);
  }, canSignIn ? () => {
    if (lastPayment) {
      const targetBtn = lastPayment.slot === "#account-phone-slot" ? signIn : upgradeSignIn;
      openSignIn(targetBtn, lastPayment.slot, lastPayment.message);
    }
  } : void 0, (event) => host.track?.(event));
  const ahaBanner = document.getElementById("yunfan-aha-nudge");
  const ahaText = document.getElementById("yf-aha-text");
  const ahaBuy = document.getElementById("yf-aha-buy");
  const ahaClose = document.getElementById("yf-aha-close");
  let ahaShown = false;
  const hideAha = () => {
    if (ahaBanner)
      ahaBanner.hidden = true;
  };
  if (ahaBuy)
    listen(ahaBuy, "click", () => {
      hideAha();
      openUpgrade();
    });
  if (ahaClose)
    listen(ahaClose, "click", hideAha);
  const feedbackUi = host.feedback && createFeedbackController(host.feedback, ui, {
    track: (event) => host.track?.(event),
    toast,
    onModalToggle(open) {
      if (open)
        setPanel(false);
      updateModalAccessibility(hasAccess(state));
    }
  });
  card.tabIndex = -1;
  panel.tabIndex = -1;
  list2.hidden = !canBuy;
  function refreshFeatures() {
    for (const f of FEATURES2) {
      let li = list2.querySelector(`[data-feature="${f}"]`);
      if (!li) {
        li = document.createElement("li");
        li.dataset.feature = f;
        list2.append(li);
      }
      li.textContent = t(`feature.${f}`);
    }
    syncShortPaywall();
  }
  function mountShortPaywall() {
    if (!topFeatures)
      return;
    card.classList.add("upgrade-card--short");
    priceTag.className = "upgrade-price";
    assure.className = "upgrade-assure";
    moreFeatures.className = "link-btn upgrade-more";
    moreFeatures.type = "button";
    listen(moreFeatures, "click", () => {
      allFeatures = !allFeatures;
      syncShortPaywall();
    });
    list2.after(moreFeatures);
    const footer = $(".upgrade-buy");
    footer.prepend(priceTag);
    buy.after(assure);
    footer.after(...[upgradeProductPage, promoSlot, buyBundle, upgradeFallbackWrap].filter((el2) => el2 !== null));
  }
  function syncShortPaywall() {
    if (!topFeatures)
      return;
    const shown3 = /* @__PURE__ */ new Set([...topFeatures, ...askedFeature ? [askedFeature] : []]);
    for (const li of list2.querySelectorAll("li"))
      li.hidden = !allFeatures && !shown3.has(li.dataset.feature ?? "");
    const allShown = FEATURES2.every((f) => shown3.has(f));
    moreFeatures.hidden = allShown;
    moreFeatures.textContent = allShown ? "" : t(allFeatures ? "paywallLess" : "paywallMore", { count: FEATURES2.length });
    moreFeatures.setAttribute("aria-expanded", String(allFeatures));
    priceTag.hidden = assure.hidden = isApple || state.pro;
    if (isApple)
      return;
    priceTag.textContent = t("proPriceTag");
    assure.textContent = wechatOnly() && locale() === "en" ? "WeChat Pay in mainland China" : t("paywallAssure");
    buy.textContent = t("buyPro").replace(/\s*[（(][^（()）]*[）)]\s*$/, "");
  }
  function localizeMembership() {
    if (proPill)
      proPill.hidden = isFreeProduct();
    if (!canBuy) {
      $("#upgrade-title").textContent = t("accountTitle");
      $(".upgrade-sub").textContent = t(canSignIn ? "accountSync" : "accountUnavailable");
    }
  }
  const newVersionView = createNewVersionView({
    t: (key, params) => t(key, params),
    panel,
    ...ui.productUrl && {
      openDownload: () => {
        const url = typeof ui.productUrl === "string" ? ui.productUrl : ui.productUrl[locale() === "zh" ? "zh" : "en"];
        if (host.openExternalUrl)
          host.openExternalUrl(url);
        else
          window.open(url, "_blank", "noopener,noreferrer");
      }
    }
  });
  mountShortPaywall();
  refreshFeatures();
  localizeMembership();
  function setBusy(next) {
    busy = next;
    for (const button of actions)
      button.disabled = next;
  }
  function failureReason(error) {
    const raw = String(error instanceof Error ? error.message : error);
    return /^(Unable to |Invalid .*response|The operation was aborted|fetch failed|Failed to fetch|NetworkError|Load failed|HTTP \d|Request failed)/i.test(raw) ? t("signInPageUnavailable") : raw;
  }
  function showMessage(target, text2, status, fallbackUrl) {
    target.textContent = text2;
    if (fallbackUrl) {
      const actions2 = document.createElement("div");
      actions2.className = "popup-fallback-actions";
      const link = document.createElement("a");
      link.className = "popup-fallback-link";
      link.href = fallbackUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = `${t("openLoginLink")} \u2197`;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "popup-copy-link";
      copy.textContent = t("copyLink");
      copy.addEventListener("click", () => {
        void copyText(fallbackUrl).then(() => {
          copy.textContent = t("linkCopied");
          window.setTimeout(() => {
            copy.textContent = t("copyLink");
          }, 1800);
        }, () => {
        });
      });
      actions2.append(link, copy);
      target.append(actions2);
    }
    target.dataset.state = status;
    target.hidden = false;
    target.scrollIntoView?.({ block: "nearest" });
  }
  function showFailure(message, key, error, status) {
    const fallbackUrl = ui.popupFallbackUrl(error);
    if (fallbackUrl)
      return showMessage(message, t("openPageYourself"), status, fallbackUrl);
    const raw = failureReason(error);
    const prefix = t(key, { error: "" }).replace(/[：:\s]+$/, "");
    showMessage(message, raw.startsWith(prefix) ? raw : t(key, { error: raw }), "error");
  }
  async function checkout(mode, message) {
    if (busy || phoneSignIn?.isVerifying() || (mode === "buy" ? !canBuy : !canSignIn))
      return false;
    const trigger = document.activeElement;
    setBusy(true);
    message.hidden = true;
    try {
      await host.checkout(mode);
      if (mode === "buy" ? !state.pro : !signedIn()) {
        showMessage(message, t(mode === "buy" ? "checkoutOpened" : "signInOpened"), mode === "buy" ? "buy" : "signIn");
      }
      return true;
    } catch (error) {
      showFailure(message, mode === "restore" ? "signInFailed" : "checkoutFailed", error, mode === "buy" ? "buy" : "signIn");
      return false;
    } finally {
      setBusy(false);
      if (trigger instanceof HTMLElement && trigger.getClientRects().length && (document.activeElement === document.body || document.activeElement === card))
        trigger.focus();
    }
  }
  let cancelArmed;
  function disarmCancel() {
    clearTimeout(cancelArmed);
    cancelArmed = void 0;
    if (cancelRenewalText)
      cancelRenewalText.textContent = t("cancelRenewal");
  }
  async function cancelRenewal() {
    if (busy || !host.cancelSubscription || !cancelRenewalBtn)
      return;
    if (cancelArmed === void 0) {
      if (cancelRenewalText)
        cancelRenewalText.textContent = t("cancelRenewalConfirm");
      cancelArmed = setTimeout(disarmCancel, 6e3);
      return;
    }
    disarmCancel();
    setBusy(true);
    accountMsg.hidden = true;
    try {
      const result = await host.cancelSubscription();
      if (result.ok) {
        setState(result.value);
        toast(t("renewalCancelled"));
      } else {
        showMessage(accountMsg, t(result.reason === "none" ? "cancelRenewalNone" : result.reason === "signedOut" ? "cancelRenewalSignedOut" : "cancelRenewalFailed"), "error");
        if (result.reason !== "unavailable")
          setState(await host.license().catch(() => state));
      }
    } catch {
      showMessage(accountMsg, t("cancelRenewalFailed"), "error");
    } finally {
      setBusy(false);
    }
  }
  let signOutArmed;
  const signOutLabelEl = signOutBtn.querySelector("[data-i18n='signOut']") ?? signOutBtn;
  function disarmSignOut() {
    clearTimeout(signOutArmed);
    signOutArmed = void 0;
    signOutLabelEl.textContent = t("signOut");
    if (upgradeSignOut)
      upgradeSignOut.textContent = t("signOut");
  }
  async function signOut(message) {
    if (busy || phoneSignIn?.isVerifying() || !canSignIn)
      return;
    if (state.pro && state.needsEmailLink === true && signOutArmed === void 0) {
      signOutLabelEl.textContent = t("signOutUnboundConfirm");
      if (upgradeSignOut)
        upgradeSignOut.textContent = t("signOutUnboundConfirm");
      showMessage(message, t("signOutUnboundWarn"), "signIn");
      signOutArmed = setTimeout(disarmSignOut, 6e3);
      return;
    }
    disarmSignOut();
    newVersionView.remove();
    phoneSignIn?.close();
    wechatPay?.close();
    setBusy(true);
    message.hidden = true;
    try {
      await host.signOut();
      const next = await host.license().catch(() => ({ pro: false, trialUntil: state.trialUntil }));
      setState(next);
      toast(t("signedOut"));
    } catch (error) {
      showMessage(message, t("signOutFailed", { error: String(error instanceof Error ? error.message : error) }), "error");
    } finally {
      setBusy(false);
      if (!signedIn())
        (dialog.hidden ? signIn : upgradeSignIn).focus();
    }
  }
  function openSignIn(button, slot, message) {
    if (busy || phoneSignIn?.isVerifying())
      return;
    wechatPay?.close();
    if (phoneSignIn) {
      message.hidden = true;
      phoneSignIn.open($(slot), button, { prefill: state.lastSignIn });
    } else
      void checkout("restore", message);
  }
  async function startAppleBuy(message) {
    if (busy || !isApple || !host.appleIap)
      return;
    setBusy(true);
    message.hidden = true;
    try {
      const res = await host.appleIap.purchase();
      if (res.cancelled)
        return;
      if (res.ok) {
        licenseKnown = true;
        const wasPro = state.pro;
        const next = res.state ?? await host.license();
        setState(next);
        if (wasPro && next.pro)
          toast(t("proUnlocked"));
        return;
      }
      showMessage(message, t("checkoutFailed", { error: res.error || t("appleIapUnavailable") }), "error");
    } catch (error) {
      showMessage(message, t("checkoutFailed", { error: String(error instanceof Error ? error.message : error) }), "error");
    } finally {
      setBusy(false);
    }
  }
  async function startAppleRestore(message) {
    if (busy || !isApple || !host.appleIap)
      return;
    setBusy(true);
    message.hidden = true;
    try {
      const res = await host.appleIap.restore();
      if (res.ok) {
        licenseKnown = true;
        const wasPro = state.pro;
        const next = res.state ?? await host.license();
        setState(next);
        if (next.pro) {
          if (wasPro)
            toast(t("proUnlocked"));
        } else
          showMessage(message, t("appleRestoreNone"), "signIn");
        return;
      }
      showMessage(message, res.error || t("appleRestoreNone"), "error");
    } catch (error) {
      showMessage(message, String(error instanceof Error ? error.message : error), "error");
    } finally {
      setBusy(false);
    }
  }
  const PREPARED_MS = 30 * 6e4;
  let prepared;
  let preparing;
  function prepareCardOrder(slot) {
    if (!wechatPay || !host.orderPro || isApple || !canBuy || !licenseKnown || state.pro || state.item?.chosen === false || wechatOnly() || locale() !== "en" || !canHoldCardForm())
      return;
    if (preparing || wechatPay.isOpen() || phoneSignIn?.isOpen())
      return;
    const pay = wechatPay;
    const park = () => {
      const mine = prepared;
      if (!mine || mine.result.status !== "redirect" || pay.isOpen() || phoneSignIn?.isOpen() || !$(slot).isConnected || $(slot).closest("[hidden]"))
        return;
      pay.park($(slot), { mode: "card", url: mine.result.url, amountCents: ui.cardAmountCents }, () => {
        if (prepared === mine)
          prepared = void 0;
      });
    };
    if (prepared && Date.now() - prepared.at < PREPARED_MS)
      return park();
    prepared = void 0;
    preparing = host.orderPro({ prepared: true }).then((result) => {
      if (result.status !== "redirect" || !canEmbedCardForm(result.url))
        return;
      prepared = { result, at: Date.now() };
      park();
    }).catch(() => {
    }).finally(() => {
      preparing = void 0;
    });
  }
  function prepareCardOrderInSight() {
    if (!dialog.hidden)
      prepareCardOrder("#upgrade-phone-slot");
    else if (!panel.hidden)
      prepareCardOrder("#account-phone-slot");
  }
  async function orderOrPrepared() {
    await preparing;
    prepared = void 0;
    return host.orderPro();
  }
  async function startBuy(button, slot, message, afterVerify = false, localeOverride) {
    if (busy || phoneSignIn?.isVerifying() || !canBuy)
      return;
    if (isApple)
      return startAppleBuy(message);
    if (!host.orderPro)
      return checkout("buy", message);
    setBusy(true);
    message.hidden = true;
    try {
      if (wechatOnly())
        localeOverride = "zh";
      const effectiveLocale = localeOverride ?? locale();
      let result = localeOverride ? await host.orderPro({ locale: localeOverride }) : await orderOrPrepared();
      if (!localeOverride && (effectiveLocale === "en" && result.status === "qr" || effectiveLocale === "zh" && result.status === "redirect")) {
        result = await host.orderPro({ locale: effectiveLocale });
      }
      if (result.status === "active") {
        licenseKnown = true;
        const wasPro = state.pro;
        setState(result.state);
        if (wasPro && result.state.pro)
          toast(t("proUnlocked"));
        return;
      }
      if (result.status === "qr") {
        if (effectiveLocale === "en") {
          showMessage(message, t("cardComingSoon"), "error");
          return;
        }
        phoneSignIn?.close();
        lastPayment = { button, slot, message };
        wechatPay?.open($(slot), button, { mode: "qr", ...result });
        return;
      }
      if (result.status === "needsPhone" && phoneSignIn) {
        if (afterVerify) {
          phoneSignIn.close();
          showMessage(message, t("checkoutFailed", { error: t("signInPageUnavailable") }), "error");
          return;
        }
        wechatPay?.close();
        phoneSignIn.open($(slot), button, {
          forPurchase: true,
          prefill: state.lastSignIn,
          onVerified: (verified) => {
            if (!verified.pro)
              void startBuy(button, slot, message, true, localeOverride);
          }
        });
        return;
      }
      if (result.status === "redirect") {
        if (effectiveLocale === "zh") {
          showMessage(message, t("checkoutFailed", { error: t("signInPageUnavailable") }), "error");
          return;
        }
        phoneSignIn?.close();
        if (wechatPay && result.url !== "about:blank") {
          lastPayment = { button, slot, message };
          wechatPay.open($(slot), button, { mode: "card", url: result.url, amountCents: ui.cardAmountCents });
        } else {
          showMessage(message, t("checkoutOpened"), "buy");
        }
        return;
      }
    } catch (error) {
      showFailure(message, "checkoutFailed", error, "buy");
    } finally {
      setBusy(false);
    }
  }
  function openBindEmail(button) {
    if (busy || phoneSignIn?.isVerifying() || !phoneSignIn)
      return;
    wechatPay?.close();
    accountMsg.hidden = true;
    phoneSignIn.open($("#account-phone-slot"), button, { forBindEmail: true, prefill: state.lastSignIn });
  }
  listen(accountBuy, "click", () => {
    host.track?.("account_buy_click");
    void startBuy(accountBuy, "#account-phone-slot", accountMsg);
  });
  if (accountBindEmail)
    listen(accountBindEmail, "click", () => openBindEmail(accountBindEmail));
  if (accountRestoreApple)
    listen(accountRestoreApple, "click", () => void startAppleRestore(accountMsg));
  listen(signIn, "click", () => openSignIn(signIn, "#account-phone-slot", accountMsg));
  listen(switchAccount, "click", () => openSignIn(switchAccount, "#account-phone-slot", accountMsg));
  listen(signOutBtn, "click", () => void signOut(accountMsg));
  if (cancelRenewalBtn)
    listen(cancelRenewalBtn, "click", () => void cancelRenewal());
  listen(buy, "click", () => {
    host.track?.("checkout_click");
    void startBuy(buy, "#upgrade-phone-slot", checkoutMsg);
  });
  for (const link of [accountProductPage, upgradeProductPage, accountBuyBundle, buyBundle]) {
    if (!link)
      continue;
    listen(link, "click", (event) => {
      if (!host.openExternalUrl)
        return;
      event.preventDefault();
      host.openExternalUrl(link.href);
    });
  }
  if (restoreApple)
    listen(restoreApple, "click", () => void startAppleRestore(checkoutMsg));
  listen(upgradeSignIn, "click", () => openSignIn(upgradeSignIn, "#upgrade-phone-slot", checkoutMsg));
  listen(upgradeSwitch, "click", () => openSignIn(upgradeSwitch, "#upgrade-phone-slot", checkoutMsg));
  listen(upgradeSignOut, "click", () => void signOut(checkoutMsg));
  if (upgradeFallbackBtn && options.fallbackAction) {
    listen(upgradeFallbackBtn, "click", () => options.fallbackAction?.run());
  }
  function setPanel(open, focus = false) {
    if (panel.hidden === !open)
      return;
    if (!open && panel.querySelector(".phone-sign-in") && phoneSignIn?.isVerifying())
      return;
    panel.hidden = !open;
    if (open) {
      panel.style.right = "";
      const left = panel.getBoundingClientRect().left;
      if (left < 8)
        panel.style.right = `${Math.round(left - 8)}px`;
      prepareCardOrder("#account-phone-slot");
    }
    if (!open && panel.querySelector(".phone-sign-in"))
      phoneSignIn?.close();
    if (!open && panel.querySelector(".wechat-pay"))
      wechatPay?.close();
    if (!open) {
      disarmCancel();
      disarmSignOut();
    }
    proBtn.setAttribute("aria-expanded", String(open));
    if (!open && focus)
      proBtn.focus();
  }
  listen(proBtn, "click", () => setPanel(Boolean(panel.hidden)));
  listen(document, "pointerdown", (event) => {
    if (event.target instanceof Node && !account.contains(event.target))
      setPanel(false);
  });
  listen(account, "focusout", (event) => {
    if (event.relatedTarget instanceof Node && event.relatedTarget !== document.body && !account.contains(event.relatedTarget)) {
      setPanel(false);
    }
  });
  function closeUpgrade() {
    if (lockedOpen() || dialog.hidden || !state.pro && card.querySelector(".phone-sign-in") && phoneSignIn?.isVerifying())
      return;
    if (card.querySelector(".phone-sign-in"))
      phoneSignIn?.close();
    if (card.querySelector(".wechat-pay"))
      wechatPay?.close();
    dialog.hidden = true;
    clearPromo?.();
    updateModalAccessibility(true);
    if (window.parent === window || document.hasFocus())
      (upgradeTrigger?.getClientRects().length ? upgradeTrigger : proBtn).focus();
    upgradeTrigger = null;
  }
  listen(window, "keydown", (event) => {
    if (feedbackUi?.isOpen()) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        feedbackUi.close(true);
      }
      return;
    }
    if (event.key === "Escape" && wechatPay?.isOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      wechatPay.close(true);
      return;
    }
    if (event.key === "Escape" && phoneSignIn?.isOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (phoneSignIn.isVerifying())
        return;
      if (phoneSignIn.isClosable())
        phoneSignIn.close(true);
      else
        closeUpgrade();
      return;
    }
    if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setPanel(false, true);
      return;
    }
    if (dialog.hidden)
      return;
    if (event.key === "Escape") {
      const menu = promoSlot?.querySelector('.yf-promo-more[aria-expanded="true"]');
      if (menu) {
        event.preventDefault();
        event.stopImmediatePropagation();
        menu.click();
        menu.focus();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      closeUpgrade();
      return;
    }
    const blocked = !hasAccess(state);
    if (!(event.target instanceof Node && (dialog.contains(event.target) || blocked && account.contains(event.target)))) {
      event.preventDefault();
      focusAction().focus();
    }
    if (event.key === "Tab") {
      const selector = "button:not(:disabled), input:not(:disabled), select";
      const controls = [
        ...blocked ? account.querySelectorAll(selector) : [],
        ...card.querySelectorAll(selector)
      ].filter((el2) => el2.getClientRects().length > 0);
      const edge = event.shiftKey ? controls[0] : controls.at(-1);
      if (edge && (document.activeElement === edge || document.activeElement === card)) {
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
      }
    }
    event.stopImmediatePropagation();
  }, true);
  listen(dialog, "pointerdown", (e) => {
    if (e.target === dialog)
      closeUpgrade();
  });
  listen(closeButton, "click", closeUpgrade);
  function updateModalAccessibility(accessible) {
    const feedbackDialog = document.getElementById("yunfan-feedback");
    const reviewBanner = document.getElementById("yunfan-review-banner");
    const fbOpen = Boolean(feedbackUi?.isOpen());
    card?.setAttribute("aria-modal", String(!dialog?.hidden && !fbOpen));
    for (const child of document.body.children) {
      if (child instanceof HTMLElement && child !== dialog && child !== feedbackDialog && child !== reviewBanner && child !== ahaBanner && child.tagName !== "SCRIPT") {
        child.inert = fbOpen || !dialog.hidden && (accessible || child !== toolbar);
      }
    }
    dialog.inert = fbOpen;
  }
  function openUpgrade(feature) {
    hideAha();
    const accessible = hasAccess(state);
    const verifying = phoneSignIn?.isVerifying();
    const free = isFreeProduct();
    const usesGone = state.freeQuota?.remaining === 0;
    const freeNeedsSignIn = free && canSignIn && !signedIn();
    if (state.pro || accessible && (verifying || !canBuy && !usesGone && !freeNeedsSignIn))
      return;
    const opening = dialog.hidden;
    if (opening) {
      upgradeTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      host.track?.("paywall_view");
    }
    setPanel(false);
    const locked = $(".upgrade-locked");
    locked.hidden = free || !feature || accessible;
    if (feature) {
      const reason = t(`lockedReason.${feature}`);
      locked.textContent = reason === `lockedReason.${feature}` ? t("locked", { feature: t(`featureName.${feature}`) }) : reason;
    }
    list2.querySelectorAll("li").forEach((li) => li.classList.toggle("highlight", li.dataset.feature === feature));
    askedFeature = feature;
    allFeatures = false;
    syncShortPaywall();
    checkoutMsg.hidden = true;
    dialog.hidden = false;
    if (opening && promoSlot && canBuy && !isApple && !free) {
      clearPromo?.();
      clearPromo = loadPaywallPromo(promoSlot, host, locale(), () => !disposed && !dialog.hidden && !state.pro && !card.querySelector(".phone-sign-in, .wechat-pay"));
    }
    prepareCardOrder("#upgrade-phone-slot");
    updateModalAccessibility(accessible);
    card.scrollTop = 0;
    const elsewhere = window.parent !== window && !document.hasFocus();
    if (!verifying && !elsewhere)
      focusAction().focus({ preventScroll: true });
    showPaywallForm();
    card.scrollTop = 0;
  }
  const offersOthers = () => (canBuy || isFreeProduct()) && !isApple && !state.pro && Boolean(t("buyBundle"));
  const wantsPaywallForm = () => (!hasAccess(state) || isFreeProduct()) && !canBuy && canSignIn && Boolean(phoneSignIn) && !signedIn();
  function showPaywallForm() {
    if (wantsPaywallForm() && !dialog.hidden && !phoneSignIn.isOpen()) {
      phoneSignIn.open($("#upgrade-phone-slot"), upgradeSignIn, { prefill: state.lastSignIn, closable: false });
    }
  }
  const mayAutoOpen = () => typeof options.autoOpen !== "function" || options.autoOpen();
  function renderState() {
    clearTimeout(expiryTimer);
    const now = Date.now();
    const accessible = hasAccess(state, now);
    document.documentElement.classList.toggle("trial-expired", !accessible);
    document.documentElement.classList.toggle("pro", accessible);
    document.documentElement.classList.toggle("pro-member", state.pro);
    const days = trialDaysLeft(state, now);
    const free = isFreeProduct();
    localizeMembership();
    const trial = !state.pro && (state.trialUntil ?? 0) > now;
    const fq = !state.pro && !trial && !isApple && state.freeQuota && state.freeQuota.total > 0 ? state.freeQuota : void 0;
    const fqVars = fq ? { total: fq.total, used: fq.used, remaining: fq.remaining } : void 0;
    const fqQuiet = Boolean(ui.quietFreeUses && fq && (fq.activeAllowed || fq.remaining > 0));
    const piece = state.item && !state.item.owned ? state.item : void 0;
    const nothingToBuy = piece?.chosen === false;
    const quiet = Boolean(ui.quietTrial && !state.pro && !piece);
    const wasProExpired = !state.pro && !piece && !trial && !isApple && signedIn() && state.expired === true;
    const status = quiet ? "" : piece ? t(state.pro ? "pieceBadge" : piece.count ? "pieceBadgeCount" : "pieceBadgeNone", { count: piece.count }) : state.pro ? t("proBadge") : wasProExpired ? t("proExpiredBadge") : trial ? t("trialBadge", { days }) : isApple ? t("appleFreeBadge") : fq && !fqQuiet ? t(fq.activeAllowed ? fq.remaining > 0 ? "freeQuotaBadge" : "freeQuotaLastBadge" : fq.remaining > 0 ? "freeQuotaReadyBadge" : "freeQuotaEndedBadge", fqVars) : t("trialEnded", { days });
    const trialDate = trial ? new Intl.DateTimeFormat(dateTag(), {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(state.trialUntil) : "";
    const trialEnd = quiet ? "" : trial ? t("trialUntil", { date: trialDate, days }) : fq?.activeAllowed ? t(fq.remaining > 0 ? "freeQuotaDetail" : "freeQuotaLastDetail", fqVars) : "";
    badge.hidden = quiet;
    badge.textContent = status;
    proBtn.setAttribute("aria-label", [t(signedIn() ? "accountHeading" : "accountTitle"), status].filter(Boolean).join(" \xB7 "));
    proBtn.hidden = !canBuy && !canSignIn && state.pro;
    account.dataset.plan = state.pro ? "pro" : free ? "trial" : trial ? days <= 2 ? "ending" : "trial" : fqQuiet ? "trial" : fq ? fq.activeAllowed ? fq.remaining <= 1 ? "ending" : "trial" : fq.remaining > 0 ? "trial" : "ending" : "ending";
    account.dataset.signedIn = String(signedIn());
    accountText.textContent = state.account || t(signedIn() ? "accountConnected" : state.pro && isApple ? "proBadge" : "accountSignedOut");
    accountHeading.textContent = t(state.pro && state.needsEmailLink && canSignIn ? "bindEmailBadge" : signedIn() ? "accountHeading" : isApple && state.pro ? "appleBindAccountSub" : canBuy ? "accountSignedOutSub" : "accountSignedOutRestoreSub");
    planStatus.hidden = quiet || free && !(state.pro && state.signInAgain);
    planTitle.textContent = quiet ? "" : piece ? t(state.pro ? "pieceActive" : piece.chosen ? "pieceLocked" : piece.count ? "pieceCount" : "pieceNone", { count: piece.count }) : state.pro ? t("proActive") : wasProExpired ? t("proExpiredTitle") : trial ? t("trialPlan") : isApple ? t("appleFreePlan") : fq && !fqQuiet ? t(fq.activeAllowed ? fq.remaining > 0 ? "freeQuotaPlan" : "freeQuotaLastPlan" : fq.remaining > 0 ? "freeQuotaPlan" : "freeQuotaEndedBadge", fqVars) : t("trialEnded");
    const paidUntil = state.pro && state.expiresAt !== void 0 && !state.signInAgain ? t(state.trial ? state.renews ? "proTrialChargesOn" : "proTrialEndsOn" : state.renews ? "proRenewsOn" : "proEndsOn", { date: new Intl.DateTimeFormat(dateTag(), { year: "numeric", month: "short", day: "numeric" }).format(state.expiresAt) }) : "";
    const basePlanDetail = paidUntil ? paidUntil : state.pro ? t(state.signInAgain ? "signInAgainDetail" : "proActiveDetail") : wasProExpired ? t("proExpiredDetail") : trial ? trialEnd : isApple ? t("applePaywallNote", { price: applePrice }) : fqQuiet ? t("freeQuotaRule", fqVars) : fq ? fq.activeAllowed ? trialEnd : fq.remaining > 0 ? t("freeQuotaReadyDetail", fqVars) : t("noProOnAccount") : t("noProOnAccount");
    const bindNote = state.pro && state.needsEmailLink && canSignIn && !state.signInAgain ? t("bindEmailPlanNote") : "";
    const notKeptNote = signedIn() && state.signInNotKept === true && !state.signInAgain ? t("signInNotKept") : "";
    planDetail.textContent = quiet ? "" : basePlanDetail + bindNote + (notKeptNote && ` \xB7 ${notKeptNote}`);
    if (isApple) {
      const buyLabel = t("appleBuyPro", { price: applePrice });
      accountBuy.textContent = buyLabel;
      buy.textContent = buyLabel;
      const perksPrice = panel.querySelector(".account-perks-price");
      if (perksPrice)
        perksPrice.textContent = applePrice;
      const updatesPerk = panel.querySelector('[data-i18n="perk.updates"]');
      if (updatesPerk)
        updatesPerk.textContent = t("applePerkUpdates");
    } else if (canBuy && !piece) {
      const buyLabel = t(wasProExpired ? "proExpiredBuy" : "buyPro");
      accountBuy.textContent = buyLabel;
      buy.textContent = buyLabel;
    }
    const productHref = typeof ui.productUrl === "string" ? ui.productUrl : ui.productUrl?.[locale()];
    const showProductLink = Boolean(canBuy && !isApple && !state.pro && productHref && t("productPageLink"));
    const paid = String(state.pro && !state.trial && !isApple && !isFreeProduct());
    if (panel.dataset.paid !== paid)
      panel.dataset.paid = paid;
    if (upgradeProductPage) {
      if (productHref)
        upgradeProductPage.href = productHref;
      upgradeProductPage.hidden = !showProductLink || isFreeProduct();
    }
    if (accountProductPage) {
      if (productHref)
        accountProductPage.href = productHref;
      accountProductPage.hidden = !showProductLink;
    }
    const bundleHref = typeof ui.bundleUrl === "string" ? ui.bundleUrl : ui.bundleUrl?.[locale()] ?? bundlePage(ui.bundleApp, locale());
    if (accountBuyBundle)
      accountBuyBundle.href = bundleHref;
    if (buyBundle && !buyBundle.dataset.promo)
      buyBundle.href = bundleHref;
    if (accountBindEmail)
      accountBindEmail.hidden = !(canSignIn && Boolean(phoneSignIn) && state.pro && state.needsEmailLink === true);
    accountBuy.hidden = !canBuy || state.pro || nothingToBuy;
    if (accountBuyBundle)
      accountBuyBundle.hidden = !offersOthers();
    if (accountRestoreApple)
      accountRestoreApple.hidden = !isApple || state.pro;
    accountPerks.hidden = !canBuy || state.pro || nothingToBuy;
    const signInKey = isApple ? state.pro ? "appleBindAccountBtn" : "appleSignInExisting" : canBuy ? "signInSecondary" : phoneSignIn ? "phoneSignIn" : "signIn";
    const paywallForm = wantsPaywallForm();
    for (const button of [signIn, upgradeSignIn])
      button.textContent = t(signInKey);
    signIn.hidden = !canSignIn || signedIn();
    syncPurchase.textContent = t("webPaymentSync");
    syncPurchase.hidden = signIn.hidden || !syncPurchase.isConnected || state.pro;
    switchAccount.hidden = !canSignIn || !signedIn();
    accountActions.hidden = !canSignIn || !signedIn();
    if (cancelRenewalBtn) {
      const renewing = locale() !== "zh" && signedIn() && state.pro && state.renews === true && state.expiresAt !== void 0 && Boolean(host.cancelSubscription);
      if (cancelRenewalBtn.hidden === renewing || !renewing || cancelArmed === void 0)
        disarmCancel();
      cancelRenewalBtn.hidden = !renewing;
    }
    feedbackUi?.syncAccount(state.account, signedIn());
    if (!canSignIn && !state.pro)
      showMessage(accountMsg, t("accountUnavailable"), "signIn");
    if (trial) {
      const wait = Math.min(Math.max(50, state.trialUntil - now + 25), 60 * 60 * 1e3);
      expiryTimer = window.setTimeout(() => {
        renderState();
        listeners.forEach((fn) => fn(state));
      }, wait);
    }
    closeButton.hidden = lockedOpen();
    if (upgradeFallbackWrap && upgradeFallbackBtn) {
      const fbLabel = lockedOpen() && options.fallbackAction ? options.fallbackAction.label().trim() : "";
      upgradeFallbackWrap.hidden = !fbLabel;
      if (fbLabel)
        upgradeFallbackBtn.textContent = fbLabel;
    }
    const fqExhausted = Boolean(fq && fq.remaining <= 0 && !fq.activeAllowed);
    const fqReadyBanner = fq && !fq.activeAllowed && fq.remaining > 0 ? t("freeQuotaReadyDetail", fqVars) : "";
    if (fq?.activeAllowed && !state.pro)
      countOnce("free_quota_open");
    else if (fqExhausted && !state.pro)
      countOnce("free_quota_exhausted");
    trialStatus.hidden = quiet || free || !(trial || !fqQuiet && (Boolean(fq?.activeAllowed) || Boolean(fqReadyBanner)));
    trialStatus.textContent = trial || fq?.activeAllowed ? trialEnd : fqReadyBanner;
    const freeSignInForm = free && canSignIn && !signedIn();
    expiredMessage.hidden = !wasProExpired && quiet && canBuy || freeSignInForm || accessible || Boolean(fq && !fqExhausted) || Boolean(piece && canBuy);
    expiredMessage.textContent = wasProExpired && canBuy ? t("trialExpiredWasPro") : quiet && canBuy ? "" : isApple ? t("applePaywallNote", { price: applePrice }) : fqExhausted ? t(topFeatures ? "paywallQuotaGone" : canBuy ? signedIn() ? "freeQuotaExpiredSignedIn" : "freeQuotaExpired" : !canSignIn ? "freeQuotaExpiredNoAccount" : signedIn() ? "freeQuotaExpiredNoPro" : "freeQuotaExpiredSignIn", fqVars) : t(canBuy ? signedIn() ? "trialExpiredSignedIn" : "trialExpired" : !canSignIn ? "trialExpiredNoAccount" : signedIn() ? "trialExpiredNoPro" : "trialExpiredSignIn");
    const opens = !free && !state.pro && typeof state.usage?.opens === "number" && state.usage.opens > 0 ? state.usage.opens : 0;
    const edits = !free && !state.pro && typeof state.usage?.edits === "number" && state.usage.edits > 0 ? state.usage.edits : 0;
    const usageText = opens > 0 && edits > 0 ? t("usageRecapBoth", { opens, edits }) : opens > 0 ? t("usageRecapOpens", { opens }) : edits > 0 ? t("usageRecapEdits", { edits }) : "";
    for (const el2 of [accountUsage, upgradeUsage]) {
      if (!el2)
        continue;
      el2.hidden = !usageText;
      if (usageText)
        el2.textContent = usageText;
    }
    buy.hidden = !canBuy || state.pro;
    if (buyBundle)
      buyBundle.hidden = !offersOthers() || Boolean(host.paywallPromo && !isFreeProduct());
    if (restoreApple)
      restoreApple.hidden = !isApple || state.pro;
    upgradeSignIn.hidden = !canSignIn || signedIn() || paywallForm;
    upgradeActions.hidden = accessible || !canSignIn || !signedIn();
    upgradeSwitch.hidden = upgradeActions.hidden;
    upgradeAccount.hidden = upgradeActions.hidden;
    upgradeAccount.textContent = state.account || t("accountConnected");
    syncShortPaywall();
    $(".upgrade-buy").hidden = buy.hidden && upgradeSignIn.hidden;
    updateModalAccessibility(accessible);
    if (accessible)
      offered = false;
    if (state.pro)
      closeUpgrade();
    else if (!accessible && !offered && mayAutoOpen()) {
      offered = true;
      if (options.autoOpen !== false && dialog.hidden)
        openUpgrade();
    }
    showPaywallForm();
  }
  let stateApplied = false;
  let lastPricingKey;
  function setState(next, known = true) {
    if (disposed)
      return;
    if (stateApplied && JSON.stringify(next) === JSON.stringify(state)) {
      if (known)
        licenseKnown = true;
      if (state.pro && !dialog.hidden)
        closeUpgrade();
      return;
    }
    const wasKnown = licenseKnown;
    const prevFreeUsed = state.freeQuota?.used ?? 0;
    stateApplied = true;
    if (known)
      licenseKnown = true;
    const wasSignedIn = signedIn();
    const wasPro = state.pro;
    state = next;
    if (licenseKnown && !state.pro)
      queueMicrotask(prepareCardOrderInSight);
    newVersionView.show(next.newVersion);
    const pricingKey = next.pricing ? JSON.stringify(next.pricing) : void 0;
    if (next.pricing && pricingKey !== lastPricingKey) {
      lastPricingKey = pricingKey;
      ui.applyPricing?.(next.pricing);
      ui.applyI18n(account);
      ui.applyI18n(dialog);
      refreshFeatures();
      localizeMembership();
      if (wechatPay?.isOpen())
        wechatPay.refreshLanguage();
    }
    const autoCompletedViaMagicLink = !wasSignedIn && signedIn() && Boolean(phoneSignIn?.isOpen()) && !phoneSignIn?.isVerifying();
    const userActivating = Boolean(phoneSignIn?.isOpen() || wechatPay?.isOpen());
    if (autoCompletedViaMagicLink) {
      phoneSignIn?.close();
    }
    if (state.pro && wechatPay?.isOpen()) {
      wechatPay.close();
    }
    if ((wasKnown || userActivating) && !wasPro && state.pro) {
      const unlocked = t(isApple && !signedIn() && canSignIn ? "appleProUnlockedBindHint" : state.needsEmailLink && canSignIn ? "bindEmailUnlockedToast" : "proUnlocked");
      toast(state.signInNotKept === true && signedIn() ? `${unlocked} \xB7 ${t("signInNotKept")}` : unlocked);
    } else if (autoCompletedViaMagicLink) {
      toast(t("magicSignedIn"));
    }
    renderState();
    if (state.pro || !dialog.hidden)
      hideAha();
    else if (wasKnown && !ahaShown && canBuy && !isApple && !ui.quietFreeUses && ahaBanner && ahaText && ahaBuy && next.freeQuota && next.freeQuota.total > 0 && next.freeQuota.used > prevFreeUsed) {
      ahaShown = true;
      ahaText.textContent = t("ahaNudgeText", { used: next.freeQuota.used, remaining: next.freeQuota.remaining, total: next.freeQuota.total });
      ahaBuy.textContent = t("ahaNudgeAction");
      ahaBanner.hidden = false;
      host.track?.("aha_nudge_view");
    }
    if ((wasKnown || userActivating) && !wasPro && state.pro && state.needsEmailLink && canSignIn && phoneSignIn && !state.item) {
      setPanel(true);
    }
    if (state.reviewPrompt)
      feedbackUi?.showReviewBanner();
    if (!wasSignedIn && signedIn()) {
      void feedbackUi?.refreshUnread();
      for (const message of [accountMsg, checkoutMsg]) {
        if (message.dataset.state === "signIn")
          message.hidden = true;
      }
      if (!panel.hidden && document.activeElement === document.body)
        proBtn.focus();
      if (!dialog.hidden && panel.hidden && !card.contains(document.activeElement))
        focusAction().focus();
    }
    listeners.forEach((fn) => fn(state));
  }
  function dispose() {
    if (disposed)
      return;
    disposed = true;
    clearTimeout(expiryTimer);
    clearTimeout(cancelArmed);
    clearTimeout(signOutArmed);
    for (const undo of cleanups.splice(0))
      undo();
    phoneSignIn?.close();
    wechatPay?.close();
    feedbackUi?.dispose();
    hideAha();
    if (!dialog.hidden) {
      dialog.hidden = true;
      clearPromo?.();
      updateModalAccessibility(true);
    }
    panel.hidden = true;
    document.documentElement.classList.remove("trial-expired", "pro", "pro-member");
    listeners.length = 0;
  }
  let receivedUpdate = false;
  let late = false;
  const unsubscribe = host.onLicenseChange((next) => {
    receivedUpdate = true;
    setState(next);
  });
  if (typeof unsubscribe === "function")
    cleanups.push(unsubscribe);
  host.onOpenAccountRequest?.(() => {
    if (disposed)
      return;
    if (!hasAccess(state))
      openUpgrade();
    else
      setPanel(true, true);
  });
  if (options.signal?.aborted)
    dispose();
  else if (options.signal)
    listen(options.signal, "abort", dispose);
  let initialKnown = true;
  const answer = host.license().catch(() => {
    initialKnown = false;
    return state;
  });
  const patience = options.firstStateMs;
  let timer;
  const initial = await (patience === void 0 ? answer : Promise.race([answer, new Promise((resolve) => {
    timer = setTimeout(() => resolve(void 0), patience);
  })]));
  clearTimeout(timer);
  if (!initial) {
    late = true;
    void answer.then((next) => {
      late = false;
      if (!disposed && !receivedUpdate)
        setState(next, initialKnown);
    });
  }
  if (isApple && host.appleIap) {
    const prod = await host.appleIap.getProduct().catch(() => void 0);
    if (prod?.formattedPrice)
      applePrice = prod.formattedPrice;
  }
  if (disposed) {
  } else {
    if (initial && !receivedUpdate)
      setState(initial, initialKnown);
    else if (isApple)
      renderState();
    void feedbackUi?.refreshUnread();
  }
  return {
    isPro: () => hasAccess(state),
    isPaidPro: () => Boolean(state.pro),
    allow(feature) {
      if (hasAccess(state) || late && !receivedUpdate)
        return true;
      if (!disposed)
        openUpgrade(feature);
      return false;
    },
    openUpgrade(feature) {
      if (!disposed)
        openUpgrade(feature);
    },
    openFeedback(tab) {
      if (!disposed)
        feedbackUi?.open(tab);
    },
    onChange(fn) {
      listeners.push(fn);
      if (stateApplied && state.reviewPrompt) {
        const snapshot = state;
        state = { ...state, reviewPrompt: void 0 };
        fn(snapshot);
      }
    },
    dispose
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/markup.js
var ACCOUNT_HTML = '    <div id="account">\n      <button id="pro" type="button" aria-expanded="false" aria-controls="account-panel" hidden>\n        <span class="account-avatar" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5.5" r="2.6"/><path d="M3.2 13.4c.7-2.2 2.5-3.4 4.8-3.4s4.1 1.2 4.8 3.4"/></svg><span id="account-unread-dot" class="account-unread-dot" hidden></span></span>\n        <span id="account-badge"></span>\n      </button>\n      <section id="account-panel" aria-labelledby="account-heading" hidden>\n        <div class="account-identity">\n          <span class="account-avatar" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5.5" r="2.6"/><path d="M3.2 13.4c.7-2.2 2.5-3.4 4.8-3.4s4.1 1.2 4.8 3.4"/></svg></span>\n          <div class="account-identity-meta">\n            <p id="account-text"></p>\n            <h2 id="account-heading" data-i18n="accountHeading"></h2>\n          </div>\n        </div>\n        <div class="account-plan">\n          <div id="account-plan-status" class="account-plan-status">\n            <div class="account-plan-head">\n              <span class="account-plan-dot" aria-hidden="true"></span>\n              <strong id="account-plan-title"></strong>\n            </div>\n            <p id="account-plan-detail"></p>\n            <p id="account-usage" class="account-usage" hidden></p>\n          </div>\n          <div id="account-perks" class="account-perks" hidden>\n            <div class="account-perks-head">\n              <span class="account-perks-label"><span class="pro-mini-badge">PRO</span><span data-i18n="proPerksTitle"></span></span>\n              <span class="account-perks-price" data-i18n="proPriceTag"></span>\n            </div>\n            <ul class="account-perks-list">%PERKS%\n            </ul>\n            <a id="account-product-page" class="product-showcase-link" href="https://www.zhiyuanv.com/software.html" target="_blank" rel="noopener noreferrer" data-i18n="productPageLink" hidden></a>\n          </div>\n        </div>\n        <div class="account-primary">\n          <button id="account-bind-email" class="buy" type="button" data-i18n="bindEmailBtn" hidden></button>\n          <button id="account-buy" class="buy" type="button" data-i18n="buyPro" hidden></button>\n          <button id="account-restore-apple" class="account-menu-item" type="button" data-i18n="restoreApple" hidden></button>\n          <button id="account-sign-in" class="buy" type="button" data-i18n="signIn" hidden></button>\n          <a id="account-buy-bundle" class="bundle-card" href="https://www.zhiyuanv.com/software.html" target="_blank" rel="noopener noreferrer" hidden>\n        <svg class="bundle-card-icon" viewBox="16 16 480 480" width="40" height="40" aria-hidden="true"><rect x="16" y="16" width="480" height="480" rx="114" fill="#172554"/><path fill="#1e3a8a" fill-opacity="0.6" d="M130 16H382A114 114 0 0 1 496 130V232Q256 304 16 252V130A114 114 0 0 1 130 16Z"/><path fill="#fff" d="M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L130 350C122 351 117 343 120 336C160 254 202 172 236 102C238 98 241 96 244 96Z"/><path fill="#93c5fd" fill-opacity="0.38" d="M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L210 344C228 262 239 178 244 96Z"/><path fill="#22d3ee" d="M284 156C288 154 293 155 297 158C350 198 386 260 394 328C395 336 389 342 381 342H274C267 342 262 336 264 329C278 274 284 216 280 164C280 160 281 157 284 156Z"/><path fill="#38bdf8" d="M110 388C176 368 294 378 404 358C409 357 413 363 409 367C374 406 308 422 226 418C172 415 134 404 109 395C104 393 105 389 110 388Z"/><path fill="#fbbf24" d="M366 94C368 112 374 118 392 120C374 122 368 128 366 146C364 128 358 122 340 120C358 118 364 112 366 94Z"/></svg>\n        <span class="bundle-card-text"><span class="bundle-card-tag" data-i18n="bundleTag"></span><strong data-i18n="bundleTitle"></strong><span data-i18n="bundleBody"></span></span>\n      </a>\n        </div>\n        <div id="account-feedback-bar" class="account-feedback-bar" hidden>\n          <button id="account-feedback-btn" class="account-menu-item account-feedback-btn" type="button"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.8A1.3 1.3 0 0 1 3.8 2.5h8.4a1.3 1.3 0 0 1 1.3 1.3v5.6a1.3 1.3 0 0 1-1.3 1.3H6.4l-3.1 2.5v-2.5H3.8a1.3 1.3 0 0 1-1.3-1.3Z"/></svg><span data-i18n="feedbackMenu"></span><span id="account-feedback-unread" class="account-feedback-pill" hidden></span></button>\n        </div>\n        <div id="account-actions" class="account-actions" hidden>\n          <button id="switch-account" class="account-menu-item" type="button"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 2.5 13.5 5 11 7.5"/><path d="M2.5 5h11"/><path d="M5 13.5 2.5 11 5 8.5"/><path d="M13.5 11h-11"/></svg><span data-i18n="switchAccount"></span></button>\n          <button id="cancel-renewal" class="account-menu-item" type="button" hidden><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M4.2 11.8 11.8 4.2"/></svg><span id="cancel-renewal-text"></span></button>\n          <button id="sign-out" class="account-menu-item danger" type="button"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5H3.8A1.3 1.3 0 0 0 2.5 3.8v8.4c0 .72.58 1.3 1.3 1.3H6"/><path d="M10.5 11 13.5 8l-3-3"/><path d="M13.5 8H6.5"/></svg><span data-i18n="signOut"></span></button>\n        </div>\n        <div id="account-phone-slot"></div>\n        <p id="account-message" class="billing-message" role="status" hidden></p>\n      </section>\n    </div>\n';
var DIALOGS_HTML = '  <div id="upgrade" hidden>\n    <div class="upgrade-card" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">\n      <button class="upgrade-close" data-i18n-title="close">\xD7</button>\n      <div class="upgrade-head">\n        <span class="pro-pill">PRO</span>\n        <h2 id="upgrade-title" data-i18n="proTitle"></h2>\n      </div>\n      <p class="upgrade-sub" data-i18n="proSubtitle"></p>\n      <p id="trial-status" hidden></p>\n      <p id="trial-expired-message" data-i18n="trialExpired" hidden></p>\n      <p id="upgrade-usage" class="upgrade-usage" hidden></p>\n      <p class="upgrade-locked" hidden></p>\n      <p id="upgrade-account" hidden></p>\n      <ul class="upgrade-features"></ul>\n      <div class="upgrade-buy">\n        <button id="buy-pro" class="buy" type="button" data-i18n="buyPro" hidden></button>\n        <button id="upgrade-sign-in" class="buy" type="button" data-i18n="signIn" hidden></button>\n        <button id="restore-apple" class="link-btn" type="button" data-i18n="restoreApple" hidden></button>\n      </div>\n      <div id="upgrade-account-actions" class="account-actions" hidden>\n        <button id="upgrade-switch-account" class="link-btn" type="button" data-i18n="switchAccount"></button>\n        <button id="upgrade-sign-out" class="link-btn danger" type="button" data-i18n="signOut"></button>\n      </div>\n      <div id="upgrade-phone-slot"></div>\n      <p id="checkout-msg" class="billing-message" role="status" hidden></p>\n      <a id="upgrade-product-page" class="product-showcase-link" href="https://www.zhiyuanv.com/software.html" target="_blank" rel="noopener noreferrer" data-i18n="productPageLink" hidden></a>\n      <div class="upgrade-promo" hidden></div>\n      <a id="buy-bundle" class="bundle-card" href="https://www.zhiyuanv.com/software.html" target="_blank" rel="noopener noreferrer" hidden>\n        <svg class="bundle-card-icon" viewBox="16 16 480 480" width="40" height="40" aria-hidden="true"><rect x="16" y="16" width="480" height="480" rx="114" fill="#172554"/><path fill="#1e3a8a" fill-opacity="0.6" d="M130 16H382A114 114 0 0 1 496 130V232Q256 304 16 252V130A114 114 0 0 1 130 16Z"/><path fill="#fff" d="M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L130 350C122 351 117 343 120 336C160 254 202 172 236 102C238 98 241 96 244 96Z"/><path fill="#93c5fd" fill-opacity="0.38" d="M244 96C249 96 254 100 256 107C266 178 264 256 252 332C251 338 246 342 240 342L210 344C228 262 239 178 244 96Z"/><path fill="#22d3ee" d="M284 156C288 154 293 155 297 158C350 198 386 260 394 328C395 336 389 342 381 342H274C267 342 262 336 264 329C278 274 284 216 280 164C280 160 281 157 284 156Z"/><path fill="#38bdf8" d="M110 388C176 368 294 378 404 358C409 357 413 363 409 367C374 406 308 422 226 418C172 415 134 404 109 395C104 393 105 389 110 388Z"/><path fill="#fbbf24" d="M366 94C368 112 374 118 392 120C374 122 368 128 366 146C364 128 358 122 340 120C358 118 364 112 366 94Z"/></svg>\n        <span class="bundle-card-text"><span class="bundle-card-tag" data-i18n="bundleTag"></span><strong data-i18n="bundleTitle"></strong><span data-i18n="bundleBody"></span></span>\n      </a>\n      <div id="upgrade-fallback-wrap" class="upgrade-fallback-wrap" hidden>\n        <button id="upgrade-fallback-btn" type="button" class="link-btn upgrade-fallback-link"></button>\n      </div>\n      <div id="upgrade-feedback-wrap" class="upgrade-feedback-wrap" hidden>\n        <button id="upgrade-feedback-btn" type="button" class="link-btn upgrade-feedback-link" data-i18n="paywallFeedback"></button>\n      </div>\n    </div>\n  </div>\n\n  <div id="yunfan-feedback" hidden>\n    <div class="yf-fb-card" role="dialog" aria-modal="true" aria-labelledby="yunfan-feedback-title">\n      <div class="yf-fb-head">\n        <h2 id="yunfan-feedback-title" data-i18n="feedbackTitle"></h2>\n        <div class="yf-fb-tabs" role="tablist">\n          <button id="yf-fb-tab-compose" type="button" role="tab" aria-selected="true" class="yf-fb-tab is-active" data-i18n="feedbackTabCompose"></button>\n          <button id="yf-fb-tab-mine" type="button" role="tab" aria-selected="false" class="yf-fb-tab"><span data-i18n="feedbackTabMine"></span><span id="yf-fb-mine-badge" class="account-feedback-pill" hidden></span></button>\n        </div>\n        <button id="yf-fb-close" type="button" class="upgrade-close" data-i18n-title="close" aria-label="Close">\xD7</button>\n      </div>\n      <form id="yf-fb-compose-pane" class="yf-fb-body">\n        <div class="yf-fb-cats" role="radiogroup">\n          <button type="button" class="yf-fb-cat is-active" data-fb-cat="bug" data-i18n="feedbackCatBug"></button>\n          <button type="button" class="yf-fb-cat" data-fb-cat="feature" data-i18n="feedbackCatFeature"></button>\n          <button type="button" class="yf-fb-cat" data-fb-cat="billing" data-i18n="feedbackCatBilling"></button>\n          <button type="button" class="yf-fb-cat" data-fb-cat="ux" data-i18n="feedbackCatUx"></button>\n        </div>\n        <div id="yf-fb-dropzone" class="yf-fb-dropzone">\n          <textarea id="yf-fb-content" rows="4" maxlength="4000" data-i18n-placeholder="feedbackPlaceholder"></textarea>\n          <div class="yf-fb-media-bar">\n            <div id="yf-fb-thumbs" class="yf-fb-thumbs"></div>\n            <button id="yf-fb-add-img" type="button" class="yf-fb-add-img"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.8"/><circle cx="5.6" cy="6" r="1.1"/><path d="m2.5 11.5 3.4-3.2 2.6 2.4 2.1-1.9 2.9 2.7"/></svg><span data-i18n="feedbackAddImage"></span></button>\n            <input id="yf-fb-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>\n          </div>\n        </div>\n        <div id="yf-fb-contact-field" class="yf-fb-field">\n          <label for="yf-fb-contact" data-i18n="feedbackContactLabel"></label>\n          <input id="yf-fb-contact" type="text" maxlength="200" data-i18n-placeholder="feedbackContactPlaceholder">\n        </div>\n        <p id="yf-fb-contact-signed" class="yf-fb-note" hidden></p>\n        <p class="yf-fb-note" data-i18n="feedbackEnvNote"></p>\n        <p id="yf-fb-status" class="billing-message" role="status" hidden></p>\n        <button id="yf-fb-submit" type="submit" class="buy" data-i18n="feedbackSubmit"></button>\n      </form>\n      <div id="yf-fb-mine-pane" class="yf-fb-body" hidden>\n        <div id="yf-fb-mine-list" class="yf-fb-list"></div>\n        <div id="yf-fb-thread-view" class="yf-fb-thread-view" hidden>\n          <button id="yf-fb-back" type="button" class="link-btn yf-fb-back" data-i18n="feedbackBackToList"></button>\n          <div id="yf-fb-thread-msgs" class="yf-fb-msgs"></div>\n          <form id="yf-fb-reply-form" class="yf-fb-reply-form">\n            <textarea id="yf-fb-reply-text" rows="2" maxlength="4000" data-i18n-placeholder="feedbackReplyPlaceholder"></textarea>\n            <div class="yf-fb-media-bar">\n              <div id="yf-fb-reply-thumbs" class="yf-fb-thumbs"></div>\n              <button id="yf-fb-reply-add-img" type="button" class="yf-fb-add-img"><span data-i18n="feedbackAddImage"></span></button>\n              <input id="yf-fb-reply-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>\n              <button id="yf-fb-reply-submit" type="submit" class="buy yf-fb-reply-btn" data-i18n="feedbackReplySend"></button>\n            </div>\n            <p id="yf-fb-reply-status" class="billing-message" role="status" hidden></p>\n          </form>\n        </div>\n      </div>\n    </div>\n    <div id="yf-fb-zoom" class="yf-fb-zoom" hidden>\n      <img id="yf-fb-zoom-img" alt="">\n    </div>\n  </div>\n\n  <aside id="yunfan-review-banner" class="yf-review-banner" role="status" hidden>\n    <span class="yf-review-ask" data-i18n="reviewBannerAsk"></span>\n    <div class="yf-review-actions">\n      <button id="yf-rev-good" type="button" class="yf-rev-btn yf-rev-btn--good" data-i18n="reviewBannerGood"></button>\n      <button id="yf-rev-feedback" type="button" class="yf-rev-btn" data-i18n="reviewBannerFeedback"></button>\n      <button id="yf-rev-close" type="button" class="yf-rev-close" data-i18n-title="close" aria-label="Close">\xD7</button>\n    </div>\n  </aside>\n\n  <aside id="yunfan-aha-nudge" class="yf-review-banner yf-aha-nudge" role="status" hidden>\n    <span id="yf-aha-text" class="yf-review-ask"></span>\n    <div class="yf-review-actions">\n      <button id="yf-aha-buy" type="button" class="yf-rev-btn yf-rev-btn--good"></button>\n      <button id="yf-aha-close" type="button" class="yf-rev-close" data-i18n-title="close" aria-label="Close">\xD7</button>\n    </div>\n  </aside>\n\n  <template id="phone-sign-in-template">\n    <form class="phone-sign-in" aria-labelledby="phone-sign-in-title">\n      <div class="phone-sign-in-head">\n        <div class="phone-sign-in-brand">\n          <span class="phone-sign-in-badge" aria-hidden="true">\n            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="2"/><path d="m2.5 4.4 5.5 4 5.5-4"/></svg>\n          </span>\n          <div>\n            <h3 id="phone-sign-in-title" data-i18n="phoneSignIn"></h3>\n            <p class="phone-sign-in-sub" data-i18n="phoneSignInSub"></p>\n          </div>\n        </div>\n        <button id="cancel-phone-sign-in" type="button" class="phone-sign-in-close" data-i18n-title="close" aria-label="Close">\n          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>\n        </button>\n      </div>\n      <div class="phone-field">\n        <label for="sign-in-phone" data-i18n="phoneNumber"></label>\n        <div class="phone-code-row phone-email-row">\n          <svg class="phone-input-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.8"/><path d="m2.4 4.2 5.6 4.2 5.6-4.2"/></svg>\n          <input id="sign-in-phone" type="text" inputmode="email" autocomplete="email" maxlength="254" required data-i18n-placeholder="phonePlaceholder">\n          <button id="send-phone-code" type="button"></button>\n        </div>\n      </div>\n      <div class="phone-field">\n        <label for="sign-in-code" data-i18n="phoneCode"></label>\n        <input id="sign-in-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required data-i18n-placeholder="phoneCodePlaceholder">\n      </div>\n      <div id="wechat-tx-field" class="phone-field" hidden>\n        <label for="sign-in-wechat-tx" data-i18n="wechatTxLabel"></label>\n        <input id="sign-in-wechat-tx" type="text" autocomplete="off" maxlength="64" data-i18n-placeholder="wechatTxPlaceholder">\n      </div>\n      <p id="phone-sign-in-status" class="billing-message" role="status" aria-live="polite" hidden></p>\n      <button class="buy" type="submit" data-i18n="phoneVerifySubmit"></button>\n      <button id="sign-in-web-payment" type="button" class="link-btn" data-i18n="webPaymentSync" hidden></button>\n      <button id="toggle-wechat-tx" type="button" class="link-btn phone-wechat-tx-toggle" data-i18n="wechatTxToggle" hidden></button>\n      <p class="phone-sign-in-hint" data-i18n="phoneSignInHint"></p>\n    </form>\n  </template>\n\n  <template id="wechat-pay-template">\n    <section class="wechat-pay" aria-labelledby="wechat-pay-title">\n      <div class="wechat-pay-head">\n        <div class="wechat-pay-brand">\n          <span class="wechat-pay-icon" aria-hidden="true">\n            <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M10 1.8 3.2 4.6v4.9c0 4.4 2.9 7.8 6.8 8.7 3.9-.9 6.8-4.3 6.8-8.7V4.6L10 1.8Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m7.2 10.1 2 2 3.8-3.9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>\n          </span>\n          <div>\n            <h3 id="wechat-pay-title" data-i18n="wechatPayTitle"></h3>\n            <p class="wechat-pay-sub" data-i18n="wechatPaySub"></p>\n          </div>\n        </div>\n        <button id="close-wechat-pay" type="button" class="phone-sign-in-close" data-i18n-title="close" aria-label="Close">\n          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>\n        </button>\n      </div>\n      <div class="wechat-pay-meta">\n        <div class="wechat-pay-meta-info">\n          <span class="wechat-pay-product"><span class="pro-mini-badge">PRO</span><span data-i18n="wechatPayProduct"></span></span>\n          <span id="wechat-pay-account" class="wechat-pay-account" hidden></span>\n        </div>\n        <strong id="wechat-pay-amount" class="wechat-pay-amount"></strong>\n      </div>\n      <div id="wechat-pay-stage" class="wechat-pay-stage">\n        <img id="wechat-pay-qr" width="168" height="168" alt="WeChat Pay QR code">\n        <div id="wechat-pay-expired" class="wechat-pay-expired" hidden>\n          <span data-i18n="wechatPayExpired"></span>\n          <button id="refresh-wechat-pay" type="button" class="wechat-refresh-btn" data-i18n="wechatPayRefresh"></button>\n        </div>\n      </div>\n      <div id="card-pay-stage" class="card-pay-stage" hidden>\n        <p id="card-pay-loading" class="card-pay-loading" role="status" hidden></p>\n        <div id="card-pay-form" class="card-pay-form"></div>\n        <button id="card-pay-btn" type="button" class="buy" data-i18n="cardPayBtn"></button>\n      </div>\n      <div class="wechat-pay-status">\n        <span class="wechat-pay-dot" aria-hidden="true"></span>\n        <span id="wechat-pay-expires"></span>\n      </div>\n      <p class="wechat-pay-note" data-i18n="wechatPayNote"></p>\n      <button id="wechat-pay-switch" type="button" class="link-btn wechat-pay-switch" hidden></button>\n      <button id="wechat-pay-sign-in" type="button" class="link-btn wechat-pay-sign-in" data-i18n="wechatPayExistingSignIn" hidden></button>\n    </section>\n  </template>';
function nodesAfter(parent, before) {
  const nodes = [];
  for (let node = before ? before.nextSibling : parent.firstChild; node; node = node.nextSibling)
    nodes.push(node);
  return nodes;
}
function mountAccountMarkup(accountSlot, perkKeys) {
  const perks = perkKeys.map((key) => `
              <li data-i18n="${key.replace(/[^\w.]/g, "")}"></li>`).join("");
  const slotBefore = accountSlot.lastChild;
  const bodyBefore = document.body.lastChild;
  accountSlot.insertAdjacentHTML("beforeend", ACCOUNT_HTML.replace("%PERKS%", perks));
  const inSlot = nodesAfter(accountSlot, slotBefore);
  document.body.insertAdjacentHTML("beforeend", DIALOGS_HTML);
  const added = [...inSlot, ...nodesAfter(document.body, bodyBefore)];
  return () => {
    for (const node of added)
      node.parentNode?.removeChild(node);
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/strings.js
var TEMPLATES = {
  "zh": {
    "accountConnected": "\u5DF2\u767B\u5F55",
    "accountHeading": "\u5DF2\u767B\u5F55",
    "accountSignedOut": "\u672A\u767B\u5F55",
    "accountSignedOutRestoreSub": "\u9A8C\u8BC1\u90AE\u7BB1\u4EE5\u540C\u6B65\u6216\u5F00\u901A Pro \u6743\u76CA",
    "accountSignedOutSub": "\u8FDE\u7EED\u5305\u6708 \xB7 \u5168\u5E73\u53F0\u4E00\u8D26\u901A\u7528",
    "accountSync": "\u9A8C\u8BC1\u90AE\u7BB1\u540E\u81EA\u52A8\u540C\u6B65 Pro \u6743\u76CA\uFF08\u90AE\u4EF6\u5185\u9644\u4E13\u5C5E\u5F00\u901A\u901A\u9053\uFF09",
    "accountTitle": "%APP% \u8D26\u53F7",
    "accountUnavailable": "\u6B64\u9762\u677F\u6682\u4E0D\u652F\u6301\u8FDE\u63A5\u8D26\u53F7\u3002",
    "buyBundle": "40+ \u6B3E\u7701\u5FC3 AI \u5DE5\u5177 \xB7 \u6D4F\u89C8\u667A\u5143\u89C6\u754C\u4EA7\u54C1\u5B98\u7F51 \u2192",
    "bundleTitle": "40+ \u6B3E\u7701\u5FC3 AI \u5DE5\u5177 \xB7 \u667A\u5143\u89C6\u754C",
    "bundleBody": "\u51E0\u79D2\u641E\u5B9A\u6700\u8017\u795E\u7684\u6838\u5BF9\u3001\u6392\u7248\u4E0E\u6574\u7406\uFF0C\u5C11\u6298\u817E\u5C11\u8FD4\u5DE5\uFF1B\u654F\u611F\u6587\u4EF6\u5168\u7A0B\u4E0D\u79BB\u7535\u8111\uFF0C\u514D\u767B\u5F55\u5C31\u80FD\u514D\u8D39\u6311\u5230\u8D81\u624B\u597D\u5DE5\u5177",
    "bundleTag": "\u63A8\u5E7F",
    "productPageLink": "\u{1F310} \u67E5\u770B %APP% \u5B98\u7F51\u5B8C\u6574\u529F\u80FD\u6F14\u793A\u4E0E\u5BA2\u6237\u7AEF\u4E0B\u8F7D\xA0\u2192",
    "buyPro": "\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09",
    "cardComingSoon": "\u6D77\u5916\u94F6\u884C\u5361\u652F\u4ED8\u5373\u5C06\u4E0A\u7EBF\u3002",
    "cardPayBtn": "\u5728\u6D4F\u89C8\u5668\u4E2D\u4ED8\u6B3E \u2197",
    "newVersionTitle": "%APP% \u6709\u65B0\u7248 {version}",
    "newVersion.harness": "\u5173\u6389\u8FD9\u4E2A\u9762\u677F\uFF0C\u51E0\u5206\u949F\u5185\u4F1A\u81EA\u52A8\u6362\u6210\u65B0\u7248\u3002\u6CA1\u6709\u6362\u7684\u8BDD\uFF0C\u5230 Harness \u7684\u201C\u8BBE\u7F6E \u2192 \u63D2\u4EF6\u201D\u91CC\u66F4\u65B0\u3002",
    "newVersion.command": "\u5728\u7EC8\u7AEF\u8FD0\u884C\u4E0B\u9762\u7684\u547D\u4EE4\uFF0C\u518D\u91CD\u542F\u5E94\u7528\uFF1A",
    "newVersion.market": "\u5230\u8FD9\u4E2A\u5E94\u7528\u7684\u63D2\u4EF6\u5E02\u573A\u91CC\u66F4\u65B0\u3002",
    "newVersion.reinstall": "\u4E0B\u8F7D\u65B0\u7248\u91CD\u65B0\u5B89\u88C5\uFF0C\u767B\u5F55\u548C\u6570\u636E\u90FD\u4F1A\u4FDD\u7559\u3002",
    "newVersionCopy": "\u590D\u5236\u547D\u4EE4",
    "newVersionCopied": "\u5DF2\u590D\u5236",
    "newVersionDownload": "\u4E0B\u8F7D\u65B0\u7248 \u2197",
    "newVersionClose": "\u5173\u95ED\u63D0\u793A",
    "cardPayBrowser": "\u8868\u5355\u6CA1\u6709\u663E\u793A\uFF1F\u5728\u6D4F\u89C8\u5668\u4E2D\u4ED8\u6B3E \u2197",
    "cardPayLoading": "\u6B63\u5728\u8F7D\u5165\u5237\u5361\u8868\u5355\u2026",
    "cardPayConfirming": "\u5DF2\u4ED8\u6B3E\uFF0C\u6B63\u5728\u89E3\u9501 Pro\u2026",
    "cardPayBank": "\u524D\u5F80\u53D1\u5361\u94F6\u884C\u9A8C\u8BC1 \u2197",
    "cardPayBankWaiting": "\u8BF7\u5728\u6D4F\u89C8\u5668\u4E2D\u5B8C\u6210\u94F6\u884C\u9A8C\u8BC1\uFF0C\u5B8C\u6210\u540E\u8FD9\u91CC\u81EA\u52A8\u89E3\u9501",
    "cardPaySub": "\u652F\u4ED8\u5B8C\u6210\u540E\u5F53\u524D\u9762\u677F\u81EA\u52A8\u89E3\u9501 Pro",
    "cardPayTitle": "\u5B89\u5168\u94F6\u884C\u5361\u7ED3\u8D26",
    "cardPayWaiting": "\u7B49\u5F85\u652F\u4ED8\u786E\u8BA4\uFF0C\u5B8C\u6210\u540E\u81EA\u52A8\u89E3\u9501\u2026",
    "checkoutFailed": "\u65E0\u6CD5\u53D1\u8D77\u652F\u4ED8\uFF1A{error}",
    "checkoutOpened": "\u8BF7\u5728\u5F39\u51FA\u7684\u7ED3\u8D26\u7A97\u53E3\u5B8C\u6210\u652F\u4ED8\uFF0C\u5B8C\u6210\u540E\u81EA\u52A8\u89E3\u9501 Pro\u3002",
    "close": "\u5173\u95ED",
    "copyLink": "\u590D\u5236\u94FE\u63A5",
    "linkCopied": "\u5DF2\u590D\u5236",
    "locked": "\u300C{feature}\u300D\u662F Pro \u529F\u80FD",
    "magicSignedIn": "\u2713 \u90AE\u7BB1\u5DF2\u81EA\u52A8\u9A8C\u8BC1\u767B\u5F55\uFF0C\u6B63\u5728\u540C\u6B65\u6743\u76CA",
    "noProOnAccount": "Pro \u5C1A\u672A\u5F00\u901A",
    "proExpiredBadge": "Pro \u5DF2\u5230\u671F",
    "proExpiredTitle": "Pro \u5DF2\u5230\u671F",
    "proExpiredDetail": "\u6709\u6548\u671F\u5DF2\u7ED3\u675F\uFF08\u5230\u671F\u672A\u81EA\u52A8\u6263\u8D39\uFF09\uFF0C\u91CD\u65B0\u5F00\u901A\u5373\u53EF\u7EE7\u7EED\u4F7F\u7528",
    "proExpiredBuy": "\u7EED\u671F Pro\uFF08%PRICE%%PER%\uFF09",
    "trialExpiredWasPro": "\u5F53\u524D\u8D26\u53F7\u7684 Pro \u6709\u6548\u671F\u5DF2\u7ED3\u675F\uFF08\u672A\u81EA\u52A8\u6263\u8D39\uFF09\u3002\u91CD\u65B0\u5F00\u901A\uFF08%PRICE%%PER%\uFF09\u5373\u53EF\u7EE7\u7EED\u4F7F\u7528\uFF0C\u6216\u5207\u6362\u5230\u5176\u4ED6\u5DF2\u5F00\u901A\u8D26\u53F7\u3002",
    "openLoginLink": "\u7EE7\u7EED\u64CD\u4F5C",
    "openPageYourself": "\u6D4F\u89C8\u5668\u6CA1\u6709\u81EA\u52A8\u6253\u5F00\uFF0C\u8BF7\u70B9\u201C\u7EE7\u7EED\u64CD\u4F5C\u201D\uFF0C\u5728\u6D4F\u89C8\u5668\u91CC\u5B8C\u6210\u3002",
    "phoneCode": "\u90AE\u7BB1\u9A8C\u8BC1\u7801\uFF08\u8F93\u5165 6 \u4F4D\u81EA\u52A8\u9A8C\u8BC1\uFF09",
    "phoneCodeInvalid": "\u9A8C\u8BC1\u7801\u9519\u8BEF\u6216\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u68C0\u67E5\u540E\u91CD\u8BD5\u3002",
    "phoneCodePlaceholder": "\u8BF7\u8F93\u5165 6 \u4F4D\u6570\u5B57\u9A8C\u8BC1\u7801",
    "phoneCodeSent": "\u9A8C\u8BC1\u7801\u5DF2\u53D1\u9001\uFF0C10 \u5206\u949F\u5185\u6709\u6548\uFF0C\u8F93\u6EE1 6 \u4F4D\u81EA\u52A8\u9A8C\u8BC1\u3002",
    "phoneCodeSentMagic": "\u9A8C\u8BC1\u90AE\u4EF6\u5DF2\u53D1\u51FA\uFF01\u5C1A\u672A\u5F00\u901A Pro \u8BF7\u76F4\u63A5\u70B9\u90AE\u4EF6\u5185\u6309\u94AE\u5B8C\u6210\u5F00\u901A\uFF0C\u652F\u4ED8\u540E\u672C\u7A97\u53E3\u81EA\u52A8\u89E3\u9501\uFF08\u65E0\u9700\u8F93\u9A8C\u8BC1\u7801\uFF09\uFF1B\u5DF2\u5F00\u901A Pro \u53EF\u76F4\u63A5\u8F93\u5165 6 \u4F4D\u9A8C\u8BC1\u7801\u3002",
    "phoneInvalid": "\u8BF7\u8F93\u5165\u6709\u6548\u7684\u90AE\u7BB1\u5730\u5740\u3002",
    "phoneNotPro": "\u5DF2\u786E\u8BA4\u8BE5\u90AE\u7BB1\uFF0C\u5F53\u524D\u5C1A\u672A\u5F00\u901A Pro\u3002\u8BF7\u70B9\u51FB\u521A\u624D\u6536\u5230\u7684\u90AE\u4EF6\u5185\u6309\u94AE\u5B8C\u6210\u5F00\u901A\uFF0C\u652F\u4ED8\u540E\u672C\u7A97\u53E3\u4F1A\u81EA\u52A8\u89E3\u9501\uFF0C\u65E0\u9700\u91CD\u8F93\u9A8C\u8BC1\u7801\u3002",
    "phoneNumber": "\u90AE\u7BB1\u5730\u5740",
    "phonePlaceholder": "name@example.com",
    "phoneRateLimited": "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    "phoneSignIn": "\u90AE\u7BB1\u9A8C\u8BC1\u767B\u5F55",
    "phoneSignInForPay": "\u7B2C 1 \u6B65\uFF1A\u9A8C\u8BC1\u90AE\u7BB1\u4EE5\u7ED1\u5B9A Pro \u6743\u76CA",
    "phoneSignInForPaySub": "\u9A8C\u8BC1\u901A\u8FC7\u540E\u7ACB\u5373\u663E\u793A\u5FAE\u4FE1\u5F00\u901A\u4E8C\u7EF4\u7801",
    "phoneSignInHint": "\u591A\u7AEF\u81EA\u52A8\u6F2B\u6E38\u540C\u6B65",
    "phoneSignInSub": "\u9996\u6B21\u9A8C\u8BC1\u81EA\u52A8\u6CE8\u518C\uFF0C\u65E0\u9700\u5BC6\u7801",
    "phoneSignInSubMagic": "\u53D1\u9001\u90AE\u4EF6\u540E\u70B9\u51FB\u90AE\u4EF6\u5185\u6309\u94AE\u5373\u53EF\u5F00\u901A\u6216\u540C\u6B65 Pro\uFF0C\u65E0\u9700\u5BC6\u7801",
    "phoneSignInUnavailable": "\u90AE\u4EF6\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    "phoneSignInUnfinished": "\u767B\u5F55\u6CA1\u6709\u5B8C\u6210\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u9A8C\u8BC1\u7801\u518D\u8BD5\u3002",
    "phoneVerifyAndPay": "\u9A8C\u8BC1\u5E76\u7EE7\u7EED\uFF08%PRICE%%PER%\uFF09",
    "phoneVerifySubmit": "\u9A8C\u8BC1\u5E76\u767B\u5F55",
    "proActive": "Pro \u4F1A\u5458",
    "proActiveDetail": "\u4F1A\u5458\u6743\u76CA\u5DF2\u751F\u6548",
    "proBadge": "PRO",
    "proPerksTitle": "Pro \u4F1A\u5458\u6743\u76CA",
    "proPriceTag": "%PRICE%%PER%",
    "proSubtitle": "%TRIAL_LEAD%\u6BCF\u6708\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u968F\u65F6\u53D6\u6D88\uFF0C\u53D6\u6D88\u540E\u7528\u5230\u5DF2\u4ED8\u8D39\u7684\u5468\u671F\u7ED3\u675F",
    "proTitle": "%APP% Pro \u4F1A\u5458",
    "proUnlocked": "%APP% Pro \u4F1A\u5458\u5DF2\u5F00\u901A",
    "appleProUnlockedBindHint": "%APP% Pro \u5DF2\u6FC0\u6D3B \xB7 \u70B9\u53F3\u4E0A\u89D2\u300CPRO\u300D\u7ED1\u5B9A\u8D26\u53F7\u5373\u53EF\u5728 %APP% \u5404\u63D2\u4EF6\u540C\u6B65\u6743\u76CA",
    "resendPhoneCode": "{seconds}s \u540E\u91CD\u53D1",
    "resendPhoneCodeNow": "\u91CD\u65B0\u53D1\u9001\u9A8C\u8BC1\u7801",
    "sendPhoneCode": "\u83B7\u53D6\u9A8C\u8BC1\u7801",
    "signIn": "\u767B\u5F55",
    "signInAgainDetail": "\u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u4EE5\u4FDD\u6301 Pro \u6743\u76CA\u540C\u6B65",
    "signInNotKept": "\u5F53\u524D\u73AF\u5883\u4E0D\u5141\u8BB8\u4FDD\u5B58\u767B\u5F55\uFF0C\u4E0B\u6B21\u6253\u5F00\u53EF\u80FD\u8981\u91CD\u65B0\u767B\u5F55\u3002\u5728\u7CFB\u7EDF\u7EC8\u7AEF\u91CC\u6253\u5F00\u5E76\u767B\u5F55\u4E00\u6B21\uFF0C\u5373\u53EF\u957F\u671F\u4FDD\u5B58\u3002",
    "signInFailed": "\u767B\u5F55\u5931\u8D25\uFF1A{error}",
    "signInOpened": "\u8BF7\u5728\u9A8C\u8BC1\u7A97\u53E3\u5B8C\u6210\u767B\u5F55\uFF0C\u5DF2\u6709 Pro \u6743\u76CA\u5C06\u81EA\u52A8\u540C\u6B65\u3002",
    "signInPageUnavailable": "\u6682\u65F6\u8FDE\u4E0D\u4E0A\u670D\u52A1\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002",
    "signInSecondary": "\u5DF2\u5F00\u901A\uFF1F\u767B\u5F55\u540C\u6B65",
    "cancelRenewal": "\u53D6\u6D88\u81EA\u52A8\u7EED\u8D39",
    "cancelRenewalConfirm": "\u518D\u70B9\u4E00\u6B21\u786E\u8BA4\u53D6\u6D88\uFF08\u5DF2\u4ED8\u8D39\u7684\u5468\u671F\u4ECD\u53EF\u7528\uFF09",
    "cancelRenewalFailed": "\u6682\u65F6\u65E0\u6CD5\u53D6\u6D88\uFF0C\u6CA1\u6709\u4EFB\u4F55\u6539\u52A8\u3002\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
    "cancelRenewalNone": "\u8FD9\u4E2A\u8D26\u53F7\u6CA1\u6709\u6B63\u5728\u7EED\u8D39\u7684\u8BA2\u9605\u3002",
    "cancelRenewalSignedOut": "\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u540E\u518D\u53D6\u6D88\u3002",
    "renewalCancelled": "\u5DF2\u53D6\u6D88\u81EA\u52A8\u7EED\u8D39\uFF0C\u4E0D\u4F1A\u518D\u6263\u6B3E",
    "proRefundWindow": "\u6C38\u4E45\u6709\u6548",
    "refundOrder": "\u8054\u7CFB\u6211\u4EEC\u5904\u7406\u8BA2\u5355",
    "refundOrderConfirm": "\u786E\u8BA4\u63D0\u4EA4",
    "refundOrderDone": "\u8BA2\u5355\u5DF2\u5904\u7406",
    "refundOrderProcessing": "\u6B63\u5728\u5904\u7406\u8BA2\u5355",
    "refundOrderExpired": "\u8FD9\u7B14\u8BA2\u5355\u4E0D\u80FD\u81EA\u52A9\u5904\u7406\uFF0C\u8BF7\u7528\u201C\u610F\u89C1\u53CD\u9988\u201D\u8054\u7CFB\u6211\u4EEC\u3002",
    "refundOrderAlreadyUsed": "\u8FD9\u7B14\u8BA2\u5355\u4E0D\u80FD\u81EA\u52A9\u5904\u7406\uFF0C\u8BF7\u7528\u201C\u610F\u89C1\u53CD\u9988\u201D\u8054\u7CFB\u6211\u4EEC\u3002",
    "refundOrderNone": "\u5F53\u524D\u8D26\u53F7\u6CA1\u6709\u53EF\u81EA\u52A9\u5904\u7406\u7684\u8BA2\u5355\u3002",
    "refundOrderSignedOut": "\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
    "refundOrderFailed": "\u6682\u65F6\u65E0\u6CD5\u5904\u7406\u8BA2\u5355\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
    "signOut": "\u9000\u51FA\u767B\u5F55",
    "signOutFailed": "\u9000\u51FA\u5931\u8D25\uFF1A{error}",
    "signedOut": "\u5DF2\u9000\u51FA\u8D26\u53F7",
    "switchAccount": "\u5207\u6362\u8D26\u53F7",
    "trialBadge": "\u8BD5\u7528 {days}\u5929",
    "trialEnded": "\u8BD5\u7528\u5DF2\u7ED3\u675F",
    "trialExpired": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%\uFF0C\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u968F\u65F6\u53D6\u6D88\uFF09\u5373\u53EF\u7EE7\u7EED\u4F7F\u7528\uFF1B\u82E5\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    "trialExpiredNoAccount": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65 Pro \u6743\u76CA\u3002",
    "trialExpiredNoPro": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u8BF7\u67E5\u770B\u9A8C\u8BC1\u90AE\u4EF6\u4E2D\u7684\u4E13\u5C5E\u5F00\u901A\u94FE\u63A5\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u3002",
    "trialExpiredSignIn": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u4F1A\u6536\u5230\u5F00\u901A\u90AE\u4EF6\uFF1A\u5728\u90AE\u4EF6\u91CC\u5B8C\u6210\u5F00\u901A\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u89E3\u9501 Pro\uFF0C\u65E0\u9700\u8F93\u5165\u9A8C\u8BC1\u7801\uFF1B\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u8F93\u5165\u9A8C\u8BC1\u7801\u5373\u53EF\u767B\u5F55\u3002",
    "trialExpiredSignedIn": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002",
    "trialPlan": "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528",
    "trialUntil": "\u514D\u8D39\u8BD5\u7528\u81F3 {date}",
    "usageRecapBoth": "\u{1F4CA} \u4F60\u7684\u4F7F\u7528\u8BB0\u5F55\uFF1A\u5DF2\u6253\u5F00 {opens} \u6B21 \xB7 \u5B8C\u6210 {edits} \u6B21\u6838\u5FC3\u64CD\u4F5C",
    "usageRecapEdits": "\u{1F4CA} \u4F60\u7684\u4F7F\u7528\u8BB0\u5F55\uFF1A\u5DF2\u5B8C\u6210 {edits} \u6B21\u6838\u5FC3\u64CD\u4F5C",
    "usageRecapOpens": "\u{1F4CA} \u4F60\u7684\u4F7F\u7528\u8BB0\u5F55\uFF1A\u5DF2\u6253\u5F00\u4F7F\u7528 {opens} \u6B21",
    "wechatPayAccount": "\u7ED1\u5B9A\u8D26\u53F7\uFF1A{account}",
    "wechatPayExpired": "\u4E8C\u7EF4\u7801\u5DF2\u8FC7\u671F",
    "wechatPayNote": "%PRICE%%PER% \xB7 %TRIAL_NOTE%\u6BCF\u6708\u81EA\u52A8\u7EED\u8D39 \xB7 \u6263\u8D39\u524D\u901A\u77E5 \xB7 \u53EF\u968F\u65F6\u53D6\u6D88",
    "wechatPayProduct": "%APP% Pro \u8FDE\u7EED\u5305\u6708",
    "wechatPayRefresh": "\u5237\u65B0\u4E8C\u7EF4\u7801",
    "wechatPaySub": "\u5FAE\u4FE1\u626B\u4E00\u626B\u786E\u8BA4\u5F00\u901A\u81EA\u52A8\u7EED\u8D39 \xB7 \u786E\u8BA4\u540E\u5373\u523B\u81EA\u52A8\u89E3\u9501",
    "wechatPayTitle": "\u5FAE\u4FE1\u626B\u7801\u5F00\u901A Pro",
    "wechatPayWaiting": "\u7B49\u5F85\u5FAE\u4FE1\u626B\u7801\u786E\u8BA4 \xB7 \u6709\u6548\u81F3 {time}",
    "wechatPayWaitingSimple": "\u7B49\u5F85\u5FAE\u4FE1\u626B\u7801\u786E\u8BA4\u2026",
    "wechatPaySwitchToQr": "\u6539\u7528\u5FAE\u4FE1\u626B\u7801\u652F\u4ED8\uFF08{price}\uFF09 \u2192",
    "wechatPaySwitchToCard": "\u6539\u7528\u6D77\u5916\u94F6\u884C\u5361\u652F\u4ED8\uFF08{price}\uFF09 \u2192",
    "ahaNudgeText": "\u5DF2\u5B8C\u6210\u9996\u6B21\u4F53\u9A8C\uFF08\u5269\u4F59 {remaining}/{total} \u6B21\u514D\u8D39\u989D\u5EA6\uFF09\xB7 \u5F00\u901A Pro\uFF08%PRICE%%PER%\uFF09\u4E0D\u9650\u6B21\u4F7F\u7528",
    "ahaNudgeAction": "\u5F00\u901A Pro",
    "restoreApple": "\u6062\u590D Apple \u8D2D\u4E70",
    "appleFreeBadge": "\u89E3\u9501 Pro",
    "appleFreePlan": "\u514D\u8D39\u4E0B\u8F7D\u4F53\u9A8C\u7248",
    "appleBuyPro": "\u901A\u8FC7 Apple \u8D2D\u4E70\u7EC8\u8EAB\u7248\uFF08{price}\uFF09",
    "applePaywallNote": "\u514D\u8D39\u4E0B\u8F7D\u53EF\u9884\u89C8\u5185\u7F6E\u793A\u4F8B \xB7 \u4E00\u6B21\u6027\u4E70\u65AD\uFF08{price}\uFF09\u6C38\u4E45\u89E3\u9501\u5168\u90E8\u529F\u80FD\u3002\u4EA4\u6613\u4E0E\u552E\u540E\u9000\u6B3E\u53D7 Apple App Store \u5B98\u65B9\u653F\u7B56\u4FDD\u969C\u3002",
    "appleSignInExisting": "\u5DF2\u6709 %APP% Pro \u8D26\u53F7\uFF1F\u767B\u5F55\u540C\u6B65",
    "appleBindAccountSub": "\u7ED1\u5B9A\u4E91\u5E06\u8D26\u53F7\uFF0C\u5728 %APP% \u5404\u63D2\u4EF6\u5171\u4EAB Pro \u6743\u76CA",
    "appleBindAccountBtn": "\u7ED1\u5B9A\u4E91\u5E06\u8D26\u53F7\uFF08\u8DE8\u7AEF\u5171\u4EAB %APP% Pro\uFF09",
    "applePhoneNotPro": "\u5DF2\u9A8C\u8BC1\u8BE5\u90AE\u7BB1\uFF0C\u5F53\u524D\u5C1A\u672A\u5F00\u901A %APP% Pro\uFF08\u4E0D\u540C\u4EA7\u54C1\u7684 Pro \u6743\u76CA\u4E92\u4E0D\u901A\u7528\uFF09\u3002\u73B0\u5728\u70B9\u51FB\u4E0A\u65B9\u6309\u94AE\u901A\u8FC7 Apple \u8D2D\u4E70\uFF0C\u5C06\u81EA\u52A8\u7ED1\u5B9A\u81F3\u6B64\u90AE\u7BB1\u5E76\u540C\u6B65\u81F3\u63D2\u4EF6\u7AEF\uFF1B\u4E5F\u53EF\u5207\u6362\u81F3\u5DF2\u5F00\u901A\u8D26\u53F7\u3002",
    "appleRestoreNone": "\u672A\u67E5\u627E\u5230\u5F53\u524D Apple \u8D26\u53F7\u7684 %APP% Pro \u8D2D\u4E70\u8BB0\u5F55\u3002",
    "appleIapUnavailable": "\u6682\u65F6\u65E0\u6CD5\u8FDE\u63A5 App Store\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216\u786E\u8BA4\u5DF2\u767B\u5F55 Mac App Store\u3002",
    "applePerkUpdates": "\u4E00\u6B21\u4E70\u65AD\u6C38\u4E45\u514D\u8D39\u5347\u7EA7 \xB7 Apple \u5B98\u65B9\u6536\u6B3E\u4E0E\u552E\u540E\u4FDD\u969C",
    "feedbackMenu": "\u610F\u89C1\u53CD\u9988 / \u62A5 Bug",
    "feedbackUnreadPill": "{count} \u6761\u65B0\u56DE\u590D",
    "paywallQuotaGone": "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\uFF0C\u5F00\u901A Pro \u540E\u7EE7\u7EED\u4F7F\u7528\u3002",
    "paywallAssure": "\u5FAE\u4FE1\u626B\u7801\u4ED8\u6B3E\uFF0C\u65E0\u9700\u6CE8\u518C%REFUND_SUB%",
    "paywallMore": "\u67E5\u770B\u5168\u90E8 {count} \u9879 Pro \u529F\u80FD",
    "paywallLess": "\u6536\u8D77",
    "paywallFeedback": "\u8BD5\u7528\u9047\u5230\u95EE\u9898\u6216\u6709\u529F\u80FD\u5EFA\u8BAE\uFF1F\u76F4\u63A5\u544A\u8BC9\u5F00\u53D1\u8005 \u203A",
    "feedbackTitle": "%APP% \u610F\u89C1\u53CD\u9988",
    "feedbackTabCompose": "\u5199\u53CD\u9988",
    "feedbackTabMine": "\u6211\u7684\u53CD\u9988",
    "feedbackCatBug": "\u529F\u80FD\u5F02\u5E38",
    "feedbackCatFeature": "\u529F\u80FD\u5EFA\u8BAE",
    "feedbackCatBilling": "\u8D26\u53F7\u4E0E\u652F\u4ED8",
    "feedbackCatUx": "\u4F53\u9A8C\u4F18\u5316",
    "feedbackPlaceholder": "\u63CF\u8FF0\u4F60\u9047\u5230\u7684\u95EE\u9898\u6216\u5EFA\u8BAE\u2026 \u652F\u6301\u76F4\u63A5 Ctrl/Cmd + V \u7C98\u8D34\u622A\u56FE\uFF0C\u6216\u62D6\u62FD\u56FE\u7247\u5230\u8FD9\u91CC",
    "feedbackAddImage": "\u6DFB\u52A0\u56FE\u7247\uFF08\u652F\u6301\u76F4\u63A5\u7C98\u8D34\u622A\u56FE\uFF0C\u6700\u591A 4 \u5F20\uFF09",
    "feedbackRemoveImage": "\u79FB\u9664\u56FE\u7247",
    "feedbackContactLabel": "\u8054\u7CFB\u65B9\u5F0F\uFF08\u9009\u586B\uFF09",
    "feedbackContactPlaceholder": "\u9009\u586B\u90AE\u7BB1\u6216\u5FAE\u4FE1\uFF0C\u65B9\u4FBF\u4FEE\u590D\u540E\u901A\u77E5\u4F60",
    "feedbackContactSignedIn": "\u56DE\u590D\u5C06\u901A\u77E5\u81F3\u767B\u5F55\u8D26\u53F7\uFF08{account}\uFF09\uFF0C\u4E5F\u53EF\u5728\u300C\u6211\u7684\u53CD\u9988\u300D\u67E5\u770B",
    "feedbackEnvNote": "\u81EA\u52A8\u9644\u5E26\u57FA\u7840\u73AF\u5883\u4FE1\u606F\uFF08\u63D2\u4EF6\u7248\u672C\u4E0E\u7CFB\u7EDF\uFF0C\u4E0D\u542B\u4EFB\u4F55\u4EE3\u7801\u6216\u6587\u6863\u5185\u5BB9\uFF09",
    "feedbackSubmit": "\u63D0\u4EA4\u53CD\u9988",
    "feedbackSubmitting": "\u6B63\u5728\u63D0\u4EA4\u2026",
    "feedbackSubmitted": "\u611F\u8C22\u53CD\u9988\uFF01\u5F00\u53D1\u8005\u56DE\u590D\u540E\u5C06\u5728\u300C\u6211\u7684\u53CD\u9988\u300D\u63D0\u9192\u4F60\u3002",
    "feedbackEmptyError": "\u8BF7\u586B\u5199\u53CD\u9988\u8BF4\u660E\u6216\u7C98\u8D34\u81F3\u5C11\u4E00\u5F20\u622A\u56FE\u3002",
    "feedbackImageTypeError": "\u4EC5\u652F\u6301 PNG\u3001JPEG\u3001WebP \u6216 GIF \u56FE\u7247\u3002",
    "feedbackImageLimitError": "\u5355\u6B21\u6700\u591A\u9644\u5E26 4 \u5F20\u56FE\u7247\u3002",
    "feedbackImageSizeError": "\u56FE\u7247\u4F53\u79EF\u8FC7\u5927\uFF08\u538B\u7F29\u540E\u9700\u5C0F\u4E8E 512KB\uFF09\uFF0C\u8BF7\u88C1\u526A\u540E\u91CD\u8BD5\u3002",
    "feedbackMineEmpty": "\u8FD8\u6CA1\u6709\u63D0\u4EA4\u8FC7\u53CD\u9988\u8BB0\u5F55",
    "feedbackMineLoading": "\u6B63\u5728\u52A0\u8F7D\u53CD\u9988\u8BB0\u5F55\u2026",
    "feedbackStatusOpen": "\u5904\u7406\u4E2D",
    "feedbackStatusClosed": "\u5DF2\u5904\u7406",
    "feedbackNewReply": "\u65B0\u56DE\u590D",
    "feedbackBackToList": "\u2190 \u8FD4\u56DE\u5217\u8868",
    "feedbackReplyPlaceholder": "\u8865\u5145\u8BF4\u660E\u6216\u7EE7\u7EED\u8FFD\u95EE\uFF08\u652F\u6301\u76F4\u63A5\u7C98\u8D34\u622A\u56FE\uFF09\u2026",
    "feedbackReplySend": "\u53D1\u9001\u8FFD\u95EE",
    "reviewBannerAsk": "\u89C9\u5F97 %APP% \u597D\u7528\u5417\uFF1F",
    "reviewBannerGood": "\u{1F44D} \u5F88\u68D2\uFF0C\u53BB\u597D\u8BC4",
    "reviewBannerFeedback": "\u{1F4AC} \u6709\u69FD\u70B9 / \u63D0\u5EFA\u8BAE",
    "bindEmailBtn": "\u7ED1\u5B9A\u8DE8\u7AEF\u540C\u6B65\u90AE\u7BB1\uFF08\u9632\u6362\u673A\u4E22\u5931\uFF09",
    "bindEmailBadge": "Pro \u5DF2\u6FC0\u6D3B \xB7 \u7A7A\u95F2\u65F6\u8BF7\u7ED1\u5B9A\u90AE\u7BB1",
    "bindEmailTitle": "\u7ED1\u5B9A\u8DE8\u7AEF\u540C\u6B65\u90AE\u7BB1",
    "bindEmailSub": "\u9A8C\u8BC1\u540E\uFF0C\u5F53\u524D\u5DF2\u5F00\u901A\u7684 Pro \u6743\u76CA\u5C06\u5173\u8054\u81F3\u8BE5\u90AE\u7BB1\uFF0C\u6362\u7535\u8111\u6216\u591A\u7AEF\u53EF\u4E00\u952E\u6062\u590D",
    "bindEmailSubmit": "\u9A8C\u8BC1\u5E76\u7ED1\u5B9A\u90AE\u7BB1",
    "bindEmailUnlockedToast": "\u2713 %APP% Pro \u5DF2\u89E3\u9501\uFF01\u5EFA\u8BAE\u987A\u624B\u7ED1\u5B9A\u90AE\u7BB1\u4EE5\u4FBF\u591A\u53F0\u7535\u8111\u540C\u6B65",
    "bindEmailPlanNote": " \xB7 \u5EFA\u8BAE\u7ED1\u5B9A\u90AE\u7BB1\u4EE5\u4FBF\u6362\u7535\u8111\u540C\u6B65",
    "signOutUnboundConfirm": "\u672A\u7ED1\u90AE\u7BB1\uFF0C\u518D\u70B9\u786E\u8BA4\u9000\u51FA",
    "signOutUnboundWarn": "\u8BF7\u5148\u7ED1\u5B9A\u90AE\u7BB1\uFF0C\u518D\u9000\u51FA\uFF0C\u540E\u7EED\u4F7F\u7528\u90AE\u7BB1\u767B\u5F55\u3002",
    "webPaymentSync": "\u521A\u5728\u5B98\u7F51\u4ED8\u8FC7\u6B3E\uFF1F\u4E00\u952E\u540C\u6B65\uFF0C\u4E0D\u7528\u9A8C\u8BC1\u7801 \u203A",
    "wechatTxToggle": "\u672A\u7ED1\u90AE\u7BB1\uFF1F\u51ED\u5FAE\u4FE1\u652F\u4ED8\u8D26\u5355\u5355\u53F7\u627E\u56DE \u203A",
    "wechatTxToggleHide": "\u6536\u8D77\u5FAE\u4FE1\u652F\u4ED8\u5355\u53F7\u627E\u56DE",
    "wechatTxLabel": "\u5FAE\u4FE1\u652F\u4ED8\u4EA4\u6613\u5355\u53F7\uFF08\u5FAE\u4FE1 \u2192 \u6211 \u2192 \u670D\u52A1 \u2192 \u94B1\u5305 \u2192 \u8D26\u5355\u8BE6\u60C5\u4E2D\u7684 28 \u4F4D\u5355\u53F7\uFF09",
    "wechatTxPlaceholder": "\u7C98\u8D34\u5FAE\u4FE1\u8D26\u5355\u8BE6\u60C5\u4E2D\u7684\u4EA4\u6613\u5355\u53F7",
    "wechatTxInvalid": "\u8BF7\u8F93\u5165\u5FAE\u4FE1\u652F\u4ED8\u8D26\u5355\u8BE6\u60C5\u4E2D\u7684\u6709\u6548\u4EA4\u6613\u5355\u53F7\uFF0828 \u4F4D\u6570\u5B57\uFF09\u3002",
    "wechatTxNotFound": "\u672A\u627E\u5230\u8BE5\u5FAE\u4FE1\u652F\u4ED8\u5355\u53F7\u5BF9\u5E94\u7684\u6709\u6548\u8BA2\u5355\uFF0C\u8BF7\u6838\u5BF9\u5FAE\u4FE1\u8D26\u5355\u8BE6\u60C5\u4E2D\u7684\u300C\u4EA4\u6613\u5355\u53F7\u300D\u3002",
    "wechatTxAlreadyLinked": "\u8BE5\u5FAE\u4FE1\u652F\u4ED8\u8BA2\u5355\u5DF2\u7ED1\u5B9A\u5176\u4ED6\u90AE\u7BB1\uFF0C\u8BF7\u76F4\u63A5\u4F7F\u7528\u539F\u7ED1\u5B9A\u90AE\u7BB1\u9A8C\u8BC1\u767B\u5F55\u3002",
    "wechatPayExistingSignIn": "\u5DF2\u8D2D\u4E70\u8FC7\uFF1F\u9A8C\u8BC1\u90AE\u7BB1 / \u51ED\u5FAE\u4FE1\u8D26\u5355\u5355\u53F7\u6062\u590D \u203A",
    "freeQuotaReadyBadge": "\u514D\u8D39\u4F53\u9A8C {remaining}/{total}",
    "freeQuotaBadge": "\u514D\u8D39\u4F53\u9A8C\u5269\u4F59 {remaining}/{total}",
    "freeQuotaLastBadge": "\u6700\u540E 1 \u6B21\u514D\u8D39\u4F53\u9A8C",
    "freeQuotaEndedBadge": "\u514D\u8D39\u4F53\u9A8C\u5DF2\u7528\u5B8C",
    "freeQuotaPlan": "\u514D\u767B\u5F55\u5B8C\u6574\u4F53\u9A8C\uFF08\u5269\u4F59 {remaining}/{total} \u6B21\uFF09",
    "freeQuotaLastPlan": "\u672C\u6B21\u4E3A\u6700\u540E 1 \u6B21\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\uFF08\u7B2C {total}/{total} \u6B21\uFF09",
    "freeQuotaReadyDetail": "\u5185\u7F6E\u793A\u4F8B\u53EF\u65E0\u9650\u4F53\u9A8C\uFF1B\u6253\u5F00\u4F60\u81EA\u5DF1\u7684\u6587\u6863\u8FD8\u53EF\u514D\u767B\u5F55\u5B8C\u6574\u4F53\u9A8C {total} \u6B21\u3002",
    "freeQuotaDetail": "\u514D\u767B\u5F55\u53EF\u5B8C\u6574\u4F53\u9A8C {total} \u6B21\u81EA\u5DF1\u7684\u6587\u6863\uFF08\u5F53\u524D\u7B2C {used}/{total} \u6B21\uFF0C\u5269\u4F59 {remaining} \u6B21\uFF09\u3002",
    "freeQuotaLastDetail": "\u5F53\u524D\u6587\u6863\u672C\u6B21\u53EF\u7EE7\u7EED\u5B8C\u6574\u4F7F\u7528\u5168\u90E8\u529F\u80FD\uFF1B\u4E0B\u6B21\u6253\u5F00\u81EA\u6709\u6587\u6863\u9700\u5F00\u901A Pro\u3002",
    "freeQuotaRule": "\u5185\u7F6E\u793A\u4F8B\u4E0D\u9650\u6B21\u3002\u4F60\u81EA\u5DF1\u7684\u6587\u6863\u53EF\u514D\u8D39\u6253\u5F00 {total} \u6B21\uFF0C\u529F\u80FD\u4E0D\u53D7\u9650\uFF1B\u540C\u4E00\u6587\u6863\u6BCF\u6253\u5F00\u4E00\u6B21\u90FD\u7B97\u4E00\u6B21\u3002",
    "freeQuotaExpired": "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09\u5373\u53EF\u7EE7\u7EED\u65E0\u9650\u4F7F\u7528\uFF1B\u82E5\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    "freeQuotaExpiredSignedIn": "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002",
    "freeQuotaExpiredSignIn": "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u4F1A\u6536\u5230\u5F00\u901A\u90AE\u4EF6\uFF1A\u5728\u90AE\u4EF6\u91CC\u5B8C\u6210\u5F00\u901A\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u89E3\u9501 Pro\uFF1B\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u8F93\u5165\u9A8C\u8BC1\u7801\u5373\u53EF\u767B\u5F55\u3002",
    "freeQuotaExpiredNoPro": "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u8BF7\u67E5\u770B\u9A8C\u8BC1\u90AE\u4EF6\u4E2D\u7684\u4E13\u5C5E\u5F00\u901A\u94FE\u63A5\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u3002",
    "freeQuotaExpiredNoAccount": "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65 Pro \u6743\u76CA\u3002"
  },
  "en": {
    "accountConnected": "Signed in",
    "accountHeading": "Signed in",
    "accountSignedOut": "Signed out",
    "accountSignedOutRestoreSub": "Verify email to sync or activate Pro",
    "accountSignedOutSub": "Membership \xB7 Synced across all platforms",
    "accountSync": "Sign in with email to sync Pro access (verification email includes a one-click upgrade link).",
    "accountTitle": "%APP% account",
    "accountUnavailable": "Account connection is not available in this panel.",
    "buyBundle": "40+ Local AI Tools \xB7 Browse ZhiyuanV Catalog \u2192",
    "bundleTitle": "40+ Local AI Tools \xB7 ZhiyuanV",
    "bundleBody": "Turn tedious checks, formatting & cleanup into seconds. Files never leave your machine\u2014try free, no sign-in.",
    "bundleTag": "Promoted",
    "productPageLink": "\u{1F310} Explore %APP% official showcase, docs & downloads\xA0\u2192",
    "buyPro": "Subscribe (%PRICE%%PER%%TRIAL_OFFER%)",
    "cardComingSoon": "International card checkout (%PRICE%) is coming soon.",
    "cardPayBtn": "Pay in your browser \u2197",
    "newVersionTitle": "%APP% {version} is out",
    "newVersion.harness": "Close this panel and it updates itself within a few minutes. If it does not, update it under Settings \u2192 Plugins in Harness.",
    "newVersion.command": "Run this in a terminal, then restart the app:",
    "newVersion.market": "Update it in this app's plugin market.",
    "newVersion.reinstall": "Download the new version and install it again. Your sign-in and data stay.",
    "newVersionCopy": "Copy command",
    "newVersionCopied": "Copied",
    "newVersionDownload": "Download \u2197",
    "newVersionClose": "Dismiss",
    "cardPayBrowser": "Form not showing? Pay in your browser \u2197",
    "cardPayLoading": "Loading the card form\u2026",
    "cardPayConfirming": "Payment received. Unlocking Pro\u2026",
    "cardPayBank": "Continue to your bank's check \u2197",
    "cardPayBankWaiting": "Finish your bank's check in the browser. Pro unlocks here by itself.",
    "cardPaySub": "%PRICE%%PER% \xB7 Unlocks Pro in this panel automatically",
    "cardPayTitle": "Secure Card Checkout (%PRICE%%PER%)",
    "cardPayWaiting": "Waiting for payment confirmation\u2026",
    "checkoutFailed": "Could not start checkout: {error}",
    "checkoutOpened": "Finish in the checkout window \u2014 Pro unlocks automatically.",
    "close": "Close",
    "copyLink": "Copy link",
    "linkCopied": "Copied",
    "locked": "\u201C{feature}\u201D is a Pro feature",
    "magicSignedIn": "\u2713 Email verified & signed in automatically",
    "noProOnAccount": "Pro is inactive",
    "proExpiredBadge": "Pro expired",
    "proExpiredTitle": "Pro expired",
    "proExpiredDetail": "Your previous Pro access has ended (no auto-renewal). Renew to continue",
    "proExpiredBuy": "Renew Pro (%PRICE%%PER%)",
    "trialExpiredWasPro": "Pro on this account has ended (it did not auto-renew). Renew (%PRICE%%PER%) to continue, or switch accounts.",
    "openLoginLink": "Continue in browser",
    "openPageYourself": "The browser did not open by itself. Click \u201CContinue in browser\u201D to finish there.",
    "phoneCode": "Verification code (auto-verifies at 6 digits)",
    "phoneCodeInvalid": "The code is incorrect or expired. Check it and try again.",
    "phoneCodePlaceholder": "Enter 6-digit code",
    "phoneCodeSent": "Code sent (valid for 10 min). Auto-verifies once entered.",
    "phoneCodeSentMagic": "Email sent! To activate Pro, click the button in the email \u2014 this window unlocks automatically once paid (no code needed). Already Pro? Enter the 6-digit code.",
    "phoneInvalid": "Enter a valid email address.",
    "phoneNotPro": "Email confirmed \u2014 this account doesn't have Pro yet. Click the button in the email we just sent to activate Pro; this window unlocks automatically once paid, no code needed.",
    "phoneNumber": "Email address",
    "phonePlaceholder": "you@example.com",
    "phoneRateLimited": "Too many attempts. Try again in a moment.",
    "phoneSignIn": "Sign in with Email",
    "phoneSignInForPay": "Step 1: Verify email to bind your Pro license",
    "phoneSignInForPaySub": "Proceeds immediately to checkout (%PRICE%%PER%) once verified",
    "phoneSignInHint": "Syncs Pro across all devices",
    "phoneSignInSub": "New emails register automatically \u2014 no password needed",
    "phoneSignInSubMagic": "Click the link in the email to activate or sync Pro \u2014 no password needed",
    "phoneSignInUnavailable": "Email verification is temporarily unavailable. Try again shortly.",
    "phoneSignInUnfinished": "Sign-in didn't finish. Get a new code and try again.",
    "phoneVerifyAndPay": "Verify & Continue (%PRICE%%PER%)",
    "phoneVerifySubmit": "Verify & Sign in",
    "proActive": "Pro member",
    "proActiveDetail": "Pro membership is active",
    "proBadge": "PRO",
    "proPerksTitle": "Pro Membership Perks",
    "proPriceTag": "%PRICE%%PER%",
    "proSubtitle": "%TRIAL_LEAD%Renews automatically until you cancel; after cancelling, access lasts to the end of the paid period",
    "proTitle": "%APP% Pro Membership",
    "proUnlocked": "%APP% Pro membership is active",
    "appleProUnlockedBindHint": "%APP% Pro is active \xB7 Click 'PRO' in the toolbar to link your email for %APP% plugins",
    "resendPhoneCode": "Resend in {seconds}s",
    "resendPhoneCodeNow": "Resend code",
    "sendPhoneCode": "Send code",
    "signIn": "Sign in",
    "signInAgainDetail": "Your sign-in expired. Sign in again to keep Pro in sync.",
    "signInNotKept": "Your sign-in could not be saved here, so you may have to sign in again next time. Open it from your system terminal and sign in once to keep it.",
    "signInFailed": "Could not sign in: {error}",
    "signInOpened": "Finish signing in \u2014 any existing Pro access will sync automatically.",
    "signInPageUnavailable": "The service can't be reached right now. Check your connection and try again.",
    "signInSecondary": "Already subscribed? Sign in",
    "cancelRenewal": "Cancel renewal",
    "cancelRenewalConfirm": "Click again to cancel (the paid period stays)",
    "cancelRenewalFailed": "Could not cancel right now, and nothing was changed. Please try again later.",
    "cancelRenewalNone": "This account has no subscription that is still renewing.",
    "cancelRenewalSignedOut": "Your sign-in has expired. Sign in again, then cancel.",
    "renewalCancelled": "Renewal cancelled: you will not be charged again",
    "proRefundWindow": "Lifetime access",
    "refundOrder": "Get help with this order",
    "refundOrderConfirm": "Confirm",
    "refundOrderDone": "Order updated",
    "refundOrderProcessing": "Order is being processed",
    "refundOrderExpired": "This order cannot be handled here. Please contact us with the feedback form.",
    "refundOrderAlreadyUsed": "This order cannot be handled here. Please contact us with the feedback form.",
    "refundOrderNone": "No self-service order was found on this account.",
    "refundOrderSignedOut": "Your sign-in has expired. Sign in again.",
    "refundOrderFailed": "Could not update this order right now. Please try again later.",
    "signOut": "Sign out",
    "signOutFailed": "Could not sign out: {error}",
    "signedOut": "Signed out",
    "switchAccount": "Switch account",
    "trialBadge": "{days}d trial",
    "trialEnded": "Trial ended",
    "trialExpired": "Your %TRIAL_DAYS%-day trial has ended. Subscribe to Pro (%PRICE%%PER%, cancel any time) to continue, or sign in if you already subscribed.",
    "trialExpiredNoAccount": "Your %TRIAL_DAYS%-day trial has ended. Open %APP% in a client that supports account sign-in.",
    "trialExpiredNoPro": "Your %TRIAL_DAYS%-day trial has ended. Use the one-click purchase link in your verification email, or switch accounts.",
    "trialExpiredSignIn": "Your %TRIAL_DAYS%-day trial has ended. Get a code to receive the upgrade email: pay from that email and Pro unlocks here automatically, no code needed. If this email already has Pro, enter the code to sign in.",
    "trialExpiredSignedIn": "Your %TRIAL_DAYS%-day trial has ended. Subscribe to Pro (%PRICE%%PER%) or switch to an account that has it.",
    "trialPlan": "%TRIAL_DAYS%-day free trial",
    "trialUntil": "Free trial ends {date}",
    "usageRecapBoth": "\u{1F4CA} Your activity: {opens} opened \xB7 {edits} actions completed",
    "usageRecapEdits": "\u{1F4CA} Your activity: {edits} actions completed",
    "usageRecapOpens": "\u{1F4CA} Your activity: {opens} sessions opened",
    "wechatPayAccount": "Account: {account}",
    "wechatPayExpired": "Session expired",
    "wechatPayNote": "%PRICE%%PER% \xB7 %TRIAL_NOTE%Renews automatically \xB7 Cancel any time",
    "wechatPayProduct": "%APP% Pro \xB7 Membership",
    "wechatPayRefresh": "Refresh",
    "wechatPaySub": "Scan to confirm auto-renewal \xB7 Unlocks Pro automatically",
    "wechatPayTitle": "WeChat Pay",
    "wechatPayWaiting": "Waiting for confirmation \xB7 Valid until {time}",
    "wechatPayWaitingSimple": "Waiting for confirmation\u2026",
    "wechatPaySwitchToQr": "\u5FAE\u4FE1\u626B\u7801\u652F\u4ED8\uFF08{price}\uFF09 \xB7 WeChat Pay \u2192",
    "wechatPaySwitchToCard": "Pay by card ({price}) \u2192",
    "ahaNudgeText": "First run complete ({remaining}/{total} free left) \xB7 Subscribe to Pro (%PRICE%%PER%) for unlimited access",
    "ahaNudgeAction": "Get Pro",
    "restoreApple": "Restore Purchases",
    "appleFreeBadge": "Unlock Pro",
    "appleFreePlan": "Free Download Preview",
    "appleBuyPro": "Buy Lifetime Pro with Apple ({price})",
    "applePaywallNote": "Free download includes starter preview \xB7 One-time purchase ({price}) unlocks full access. Billing & refund requests are handled by Apple App Store.",
    "appleSignInExisting": "Already own %APP% Pro? Sign in to sync",
    "appleBindAccountSub": "Link a Yunfan account to share %APP% Pro across your %APP% plugins",
    "appleBindAccountBtn": "Link Yunfan Account (Sync %APP% Pro)",
    "applePhoneNotPro": "Email verified \u2014 this account does not have %APP% Pro yet (Pro licenses are separate per product). Purchase above with Apple now to auto-link %APP% Pro to this email, or switch accounts.",
    "appleRestoreNone": "No previous %APP% Pro purchase was found on this Apple Account.",
    "appleIapUnavailable": "Unable to connect to the App Store. Please check your connection and App Store sign-in.",
    "applePerkUpdates": "Free lifetime upgrades \xB7 Official Apple App Store purchase protection",
    "feedbackMenu": "Send Feedback / Report Bug",
    "feedbackUnreadPill": "{count} new",
    "paywallQuotaGone": "You've used all {total} free uses. Get Pro to continue.",
    "paywallAssure": "Pay by card, no sign-up needed%REFUND_SUB%",
    "paywallMore": "See all {count} Pro features",
    "paywallLess": "Show less",
    "paywallFeedback": "Hit an issue or have a suggestion? Tell the developer \u203A",
    "feedbackTitle": "%APP% Feedback",
    "feedbackTabCompose": "Write",
    "feedbackTabMine": "My Feedback",
    "feedbackCatBug": "Bug",
    "feedbackCatFeature": "Feature",
    "feedbackCatBilling": "Billing",
    "feedbackCatUx": "UX",
    "feedbackPlaceholder": "Describe the issue or idea\u2026 Press Ctrl/Cmd + V to paste screenshots, or drag images here",
    "feedbackAddImage": "Add image (or paste screenshot, max 4)",
    "feedbackRemoveImage": "Remove image",
    "feedbackContactLabel": "Contact (optional)",
    "feedbackContactPlaceholder": "Optional email so we can notify you when fixed",
    "feedbackContactSignedIn": "Replies notify {account} and appear in My Feedback",
    "feedbackEnvNote": "Includes basic app version & OS info (never your code or documents)",
    "feedbackSubmit": "Send Feedback",
    "feedbackSubmitting": "Sending\u2026",
    "feedbackSubmitted": "Thanks! You'll be notified in My Feedback when we reply.",
    "feedbackEmptyError": "Please enter a message or paste at least one screenshot.",
    "feedbackImageTypeError": "Only PNG, JPEG, WebP, and GIF images are supported.",
    "feedbackImageLimitError": "You can attach at most 4 images.",
    "feedbackImageSizeError": "Image is too large (must be under 512 KB after compression).",
    "feedbackMineEmpty": "No feedback submitted yet",
    "feedbackMineLoading": "Loading feedback\u2026",
    "feedbackStatusOpen": "Open",
    "feedbackStatusClosed": "Resolved",
    "feedbackNewReply": "New reply",
    "feedbackBackToList": "\u2190 Back",
    "feedbackReplyPlaceholder": "Add details or reply (paste screenshots supported)\u2026",
    "feedbackReplySend": "Send Reply",
    "reviewBannerAsk": "Enjoying %APP% so far?",
    "reviewBannerGood": "\u{1F44D} Love it, rate 5\u2605",
    "reviewBannerFeedback": "\u{1F4AC} Share feedback",
    "bindEmailBtn": "Link email for cross-device sync",
    "bindEmailBadge": "Pro active \xB7 link email later",
    "bindEmailTitle": "Link email for cross-device sync",
    "bindEmailSub": "Link your email so you can restore Pro on other computers anytime",
    "bindEmailSubmit": "Verify & Link Email",
    "bindEmailUnlockedToast": "\u2713 %APP% Pro unlocked! Link an email anytime to sync across devices",
    "bindEmailPlanNote": " \xB7 Link an email for multi-device sync",
    "signOutUnboundConfirm": "Unlinked \xB7 Click again to sign out",
    "signOutUnboundWarn": "Link an email first, then sign out. You\u2019ll sign in with that email from now on.",
    "webPaymentSync": "Just paid on our website? Sync in one click, no code \u203A",
    "wechatTxToggle": "Paid via WeChat without email? Recover by transaction ID \u203A",
    "wechatTxToggleHide": "Hide WeChat transaction ID recovery",
    "wechatTxLabel": "WeChat Pay transaction ID (28-digit ID in your WeChat receipt)",
    "wechatTxPlaceholder": "Paste your WeChat Pay transaction ID",
    "wechatTxInvalid": "Enter a valid WeChat Pay transaction ID from your WeChat receipt.",
    "wechatTxNotFound": "No paid order matched that WeChat transaction ID. Check the ID in your WeChat receipt.",
    "wechatTxAlreadyLinked": "That WeChat purchase is already linked to another email. Sign in with that email directly.",
    "wechatPayExistingSignIn": "Already purchased? Sign in or recover by receipt ID \u203A",
    "freeQuotaReadyBadge": "Free {remaining}/{total}",
    "freeQuotaBadge": "Free {remaining}/{total} left",
    "freeQuotaLastBadge": "Last free use",
    "freeQuotaEndedBadge": "Free uses ended",
    "freeQuotaPlan": "Free full access ({remaining}/{total} left)",
    "freeQuotaLastPlan": "Final free full-access session ({total}/{total})",
    "freeQuotaReadyDetail": "The starter demo is always free, plus {total} full-featured sessions on your own files.",
    "freeQuotaDetail": "Enjoy {total} full-featured sessions on your own files without sign-in (session {used}/{total}, {remaining} left).",
    "freeQuotaLastDetail": "Full features remain active for this session; opening your next file requires Pro.",
    "freeQuotaRule": "The built-in demo is always free. Your own files open {total} times for free with every feature; each opening counts, the same file included.",
    "freeQuotaExpired": "You've used all {total} free full-featured sessions on your own files. Subscribe to Pro (%PRICE%%PER%%TRIAL_OFFER%) for unlimited access, or sign in if you already have Pro.",
    "freeQuotaExpiredSignedIn": "You've used all {total} free sessions on your own files. Subscribe to Pro (%PRICE%%PER%%TRIAL_OFFER%) or switch to an account that has it.",
    "freeQuotaExpiredSignIn": "You've used all {total} free sessions on your own files. Get a code to receive the upgrade email \u2014 Pro unlocks here automatically once completed, or enter the code if you already own Pro.",
    "freeQuotaExpiredNoPro": "You've used all {total} free sessions on your own files. Use the one-click link in your verification email, or switch accounts.",
    "freeQuotaExpiredNoAccount": "You've used all {total} free sessions on your own files. Open %APP% in a client that supports account sign-in."
  }
};
var USAGE_TEMPLATES = {
  zh: {
    trialBadge: "\u8BD5\u7528 \xB7 \u5269 {days} \u4E2A\u4F7F\u7528\u65E5",
    trialPlan: "\u514D\u8D39\u8BD5\u7528 \xB7 \u5171 %TRIAL_DAYS% \u4E2A\u4F7F\u7528\u65E5",
    trialUntil: "\u8FD8\u5269 {days} \u4E2A\u4F7F\u7528\u65E5\uFF08\u7528\u5230 %APP% \u7684\u90A3\u5929\u624D\u7B97\u4E00\u5929\uFF09"
  },
  en: {
    trialBadge: "Trial \xB7 {days}d of use left",
    trialPlan: "Free trial \xB7 %TRIAL_DAYS% days of use",
    trialUntil: "Days of use left: {days}. Only a day on which you use %APP% counts."
  }
};
var USAGE_ENDED = {
  zh: ["%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002", "%TRIAL_DAYS% \u4E2A\u4F7F\u7528\u65E5\u7684\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002"],
  en: ["Your %TRIAL_DAYS%-day trial has ended.", "Your free trial (%TRIAL_DAYS% days of use) has ended."]
};
var SUBSCRIPTION_TEMPLATES = {
  zh: {
    paywallAssure: "\u5FAE\u4FE1\u626B\u7801\u4ED8\u6B3E\uFF0C\u65E0\u9700\u6CE8\u518C \xB7 %TRIAL_LEAD%\u6BCF\u6708\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u968F\u65F6\u53D6\u6D88",
    proRenewsOn: "\u4E0B\u6B21\u7EED\u8D39\uFF1A{date}",
    proEndsOn: "\u5DF2\u53D6\u6D88\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u7528\u5230 {date}",
    proTrialChargesOn: "\u514D\u8D39\u8BD5\u7528\u4E2D \xB7 {date} \u8D77\u81EA\u52A8\u6263\u8D39",
    proTrialEndsOn: "\u5DF2\u53D6\u6D88\u81EA\u52A8\u7EED\u8D39\uFF0C\u8BD5\u7528\u53EF\u7528\u5230 {date}"
  },
  en: {
    paywallAssure: "Pay by card, no sign-up needed. %TRIAL_LEAD%Renews automatically until you cancel",
    proRenewsOn: "Renews on {date}",
    proEndsOn: "Renewal cancelled \xB7 access until {date}",
    proTrialChargesOn: "Free trial \xB7 first charge on {date}",
    proTrialEndsOn: "Renewal cancelled \xB7 trial lasts until {date}"
  }
};
var NO_LOCAL_TRIAL_TEMPLATES = {
  zh: {
    trialEnded: "\u672A\u5F00\u901A Pro",
    trialExpired: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF0C\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u968F\u65F6\u53D6\u6D88\uFF09\u5373\u53EF\u4F7F\u7528\uFF1B\u82E5\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    trialExpiredNoAccount: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65 Pro \u6743\u76CA\u3002",
    trialExpiredNoPro: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u8BF7\u67E5\u770B\u9A8C\u8BC1\u90AE\u4EF6\u4E2D\u7684\u4E13\u5C5E\u5F00\u901A\u94FE\u63A5\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u3002",
    trialExpiredSignIn: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u4F1A\u6536\u5230\u5F00\u901A\u90AE\u4EF6\uFF1A\u5728\u90AE\u4EF6\u91CC\u5B8C\u6210\u5F00\u901A\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u89E3\u9501 Pro\uFF0C\u65E0\u9700\u8F93\u5165\u9A8C\u8BC1\u7801\uFF1B\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u8F93\u5165\u9A8C\u8BC1\u7801\u5373\u53EF\u767B\u5F55\u3002",
    trialExpiredSignedIn: "\u5F53\u524D\u8D26\u53F7\u5C1A\u672A\u5F00\u901A Pro\u3002\u53EF\u7ACB\u5373\u5F00\u901A\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002"
  },
  en: {
    trialEnded: "Free plan",
    trialExpired: "This is a Pro feature. Subscribe to Pro (%PRICE%%PER%%TRIAL_OFFER%, cancel any time) to use it, or sign in if you already subscribed.",
    trialExpiredNoAccount: "This is a Pro feature. Open %APP% in a client that supports account sign-in.",
    trialExpiredNoPro: "This is a Pro feature. Use the one-click link in your verification email, or switch accounts.",
    trialExpiredSignIn: "This is a Pro feature. Get a code to receive the upgrade email: subscribe from that email and Pro unlocks here automatically, no code needed. If this email already has Pro, enter the code to sign in.",
    trialExpiredSignedIn: "This account has no Pro yet. Subscribe (%PRICE%%PER%%TRIAL_OFFER%) or switch to an account that has it."
  }
};
var LIFETIME_TEMPLATES = {
  zh: {
    paywallAssure: "\u5FAE\u4FE1\u626B\u7801\u4ED8\u6B3E\uFF0C\u65E0\u9700\u6CE8\u518C%REFUND_SUB%",
    accountSignedOutSub: "\u7EC8\u8EAB\u4E70\u65AD \xB7 \u5168\u5E73\u53F0\u4E00\u8D26\u901A\u7528",
    buyPro: "\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09",
    phoneSignInForPaySub: "\u9A8C\u8BC1\u901A\u8FC7\u540E\u7ACB\u5373\u663E\u793A\u5FAE\u4FE1\u652F\u4ED8\u4E8C\u7EF4\u7801",
    phoneVerifyAndPay: "\u9A8C\u8BC1\u5E76\u7EE7\u7EED\uFF08%PRICE%\uFF09",
    proPriceTag: "%PRICE% \xB7 \u7EC8\u8EAB",
    proSubtitle: "\u4E00\u6B21\u4E70\u65AD\u6C38\u4E45\u6709\u6548\uFF0C\u65E0\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    trialExpired: "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u5373\u53EF\u6C38\u4E45\u4F7F\u7528\uFF1B\u82E5\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    trialExpiredSignedIn: "%TRIAL_DAYS% \u5929\u514D\u8D39\u8BD5\u7528\u5DF2\u7ED3\u675F\u3002\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002",
    freeQuotaExpired: "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u70B9\u51FB\u4E0B\u65B9\u6309\u94AE\u5FAE\u4FE1\u626B\u7801\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u5373\u523B\u6C38\u4E45\u89E3\u9501\u65E0\u9650\u4F7F\u7528\uFF1B\u82E5\u5DF2\u8D2D\u4E70\u8BF7\u767B\u5F55\u6062\u590D\u3002",
    freeQuotaExpiredSignedIn: "{total} \u6B21\u81EA\u6709\u6587\u6863\u514D\u8D39\u5B8C\u6574\u4F53\u9A8C\u5DF2\u7528\u5B8C\u3002\u53EF\u7ACB\u5373\u5F00\u901A\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u8D2D\u4E70\u7684\u8D26\u53F7\u3002",
    bindEmailSub: "\u9A8C\u8BC1\u540E\uFF0C\u5F53\u524D\u5FAE\u4FE1\u5DF2\u8D2D\u7684 Pro \u7EC8\u8EAB\u6743\u76CA\u5C06\u6C38\u4E45\u5173\u8054\u81F3\u8BE5\u90AE\u7BB1\uFF0C\u6362\u7535\u8111\u6216\u591A\u7AEF\u53EF\u4E00\u952E\u6062\u590D",
    bindEmailUnlockedToast: "\u2713 %APP% Pro \u5DF2\u6C38\u4E45\u89E3\u9501\uFF01\u5EFA\u8BAE\u987A\u624B\u7ED1\u5B9A\u90AE\u7BB1\u4EE5\u4FBF\u591A\u53F0\u7535\u8111\u540C\u6B65",
    wechatPayNote: "%PRICE% \u7EC8\u8EAB\u4E70\u65AD \xB7 %REFUND_NOTE%",
    wechatPayProduct: "%APP% Pro \u7EC8\u8EAB\u4F1A\u5458",
    wechatPaySub: "\u5FAE\u4FE1\u626B\u4E00\u626B\u652F\u4ED8 \xB7 \u4ED8\u6B3E\u540E\u5373\u523B\u6C38\u4E45\u89E3\u9501",
    ahaNudgeText: "\u5DF2\u5B8C\u6210\u9996\u6B21\u4F53\u9A8C\uFF08\u5269\u4F59 {remaining}/{total} \u6B21\u514D\u8D39\u989D\u5EA6\uFF09\xB7 %PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF0C\u65E0\u9650\u5904\u7406\u81EA\u6709\u5185\u5BB9"
  },
  en: {
    paywallAssure: "Pay by card, no sign-up needed%REFUND_SUB%",
    accountSignedOutSub: "Lifetime access \xB7 Synced across all platforms",
    buyPro: "Unlock Pro (%PRICE% \xB7 Lifetime%REFUND_TAG%)",
    cardPaySub: "%PRICE% \xB7 Lifetime \xB7 Unlocks Pro in this panel automatically",
    phoneSignInForPaySub: "Proceeds immediately to checkout (%PRICE%) once verified",
    phoneVerifyAndPay: "Verify & Continue (%PRICE%)",
    proPriceTag: "%PRICE% \xB7 Lifetime",
    proSubtitle: "One-time purchase \xB7 Lifetime access \xB7 No subscription%REFUND_SUB%",
    signInSecondary: "Already purchased? Sign in",
    trialExpired: "Your %TRIAL_DAYS%-day trial has ended. Unlock Pro (%PRICE% one-time%REFUND_TAG%) to continue, or sign in if you already purchased.",
    trialExpiredSignedIn: "Your %TRIAL_DAYS%-day trial has ended. Unlock Pro (%PRICE% one-time%REFUND_TAG%) or switch to an account that has it.",
    freeQuotaExpired: "You've used all {total} free full-featured sessions on your own files. Unlock Pro (%PRICE% one-time%REFUND_TAG%) for unlimited lifetime access, or sign in if you already purchased.",
    freeQuotaExpiredSignedIn: "You've used all {total} free sessions on your own files. Unlock Pro (%PRICE% one-time%REFUND_TAG%) or switch to an account that has it.",
    wechatPayNote: "%PRICE% one-time \xB7 %REFUND_NOTE%",
    wechatPayProduct: "%APP% Pro \xB7 Lifetime",
    ahaNudgeText: "First run complete ({remaining}/{total} free left) \xB7 %PRICE% one-time%REFUND_TAG% for unlimited lifetime access"
  }
};
var LIFETIME_NO_LOCAL_TRIAL_TEMPLATES = {
  zh: {
    trialEnded: "\u672A\u5F00\u901A Pro",
    trialExpired: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u5373\u53EF\u6C38\u4E45\u4F7F\u7528\uFF1B\u82E5\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    trialExpiredNoAccount: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65 Pro \u6743\u76CA\u3002",
    trialExpiredNoPro: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u8BF7\u67E5\u770B\u9A8C\u8BC1\u90AE\u4EF6\u4E2D\u7684\u4E13\u5C5E\u5F00\u901A\u94FE\u63A5\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u3002",
    trialExpiredSignIn: "\u8FD9\u662F Pro \u529F\u80FD\u3002\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u4F1A\u6536\u5230\u5F00\u901A\u90AE\u4EF6\uFF1A\u5728\u90AE\u4EF6\u91CC\u5B8C\u6210\u5F00\u901A\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u89E3\u9501 Pro\uFF0C\u65E0\u9700\u8F93\u5165\u9A8C\u8BC1\u7801\uFF1B\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\u8F93\u5165\u9A8C\u8BC1\u7801\u5373\u53EF\u767B\u5F55\u3002",
    trialExpiredSignedIn: "\u5F53\u524D\u8D26\u53F7\u5C1A\u672A\u5F00\u901A Pro\u3002\u53EF\u7ACB\u5373\u5F00\u901A\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002"
  },
  en: {
    trialEnded: "Free plan",
    trialExpired: "This is a Pro feature. Unlock Pro (%PRICE% one-time%REFUND_TAG%) to use it, or sign in if you already purchased.",
    trialExpiredNoAccount: "This is a Pro feature. Open %APP% in a client that supports account sign-in.",
    trialExpiredNoPro: "This is a Pro feature. Use the one-click link in your verification email, or switch accounts.",
    trialExpiredSignIn: "This is a Pro feature. Get a code to receive the upgrade email: pay from that email and Pro unlocks here automatically, no code needed. If this email already has Pro, enter the code to sign in.",
    trialExpiredSignedIn: "This account has no Pro yet. Unlock Pro (%PRICE% one-time%REFUND_TAG%) or switch to an account that has it."
  }
};
var PASS_WORDING_ZH = [
  ["%PRICE% \u7EC8\u8EAB\u4E70\u65AD", "%PRICE% / \u5E74"],
  ["\u5373\u53EF\u6C38\u4E45\u4F7F\u7528", "\u5373\u53EF\u4F7F\u7528"],
  ["\u5373\u523B\u6C38\u4E45\u89E3\u9501\u65E0\u9650\u4F7F\u7528", "\u5373\u523B\u89E3\u9501\u4E00\u5E74"],
  ["\u5373\u523B\u6C38\u4E45\u89E3\u9501", "\u5373\u523B\u89E3\u9501\u4E00\u5E74"]
];
var PASS_WORDING_EN = [
  ["%PRICE% \xB7 Lifetime", "%PRICE% \xB7 One year"],
  ["%PRICE% one-time", "%PRICE% for one year"],
  [" for unlimited lifetime access", " and use it without limits"]
];
var PASS_ONCE_EN = {
  paywallAssure: "Pay by card, no sign-up needed \xB7 Does not renew%REFUND_SUB%",
  accountSignedOutSub: "One payment for one year \xB7 Synced across all platforms",
  proSubtitle: "One payment for one year \xB7 Does not renew%REFUND_SUB%",
  wechatPayNote: "%PRICE% for one year \xB7 Does not renew%REFUND_SUB%",
  wechatPayProduct: "%APP% Pro \xB7 One year",
  proExpiredBuy: "Renew for 1 year (%PRICE%)",
  trialExpiredWasPro: "Your 1-year Pro pass on this account has ended (no auto-renewal). Renew for 1 year (%PRICE%) or switch accounts."
};
var PASS_TEMPLATES = {
  zh: {
    paywallAssure: "\u5FAE\u4FE1\u626B\u7801\u4ED8\u6B3E\uFF0C\u65E0\u9700\u6CE8\u518C \xB7 \u5230\u671F\u4E0D\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    accountSignedOutSub: "\u4E00\u6B21\u4ED8\u6B3E\u7528\u4E00\u5E74 \xB7 \u5168\u5E73\u53F0\u4E00\u8D26\u901A\u7528",
    phoneVerifyAndPay: "\u9A8C\u8BC1\u5E76\u7EE7\u7EED\uFF08%PRICE% / \u5E74\uFF09",
    proPriceTag: "%PRICE% / \u5E74",
    proSubtitle: "\u4E00\u6B21\u4ED8\u6B3E\u7528\u4E00\u5E74\uFF0C\u5230\u671F\u4E0D\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    proEndsOn: "\u6709\u6548\u671F\u81F3 {date} \xB7 \u5230\u671F\u4E0D\u81EA\u52A8\u7EED\u8D39",
    proExpiredBuy: "\u7EED\u671F\u4E00\u5E74\uFF08%PRICE% / \u5E74\uFF09",
    trialExpiredWasPro: "\u5F53\u524D\u8D26\u53F7\u7684 Pro \u4E00\u5E74\u6709\u6548\u671F\u5DF2\u7ED3\u675F\uFF08\u5230\u671F\u672A\u81EA\u52A8\u6263\u8D39\uFF09\u3002\u7EED\u671F\u4E00\u5E74\uFF08%PRICE% / \u5E74\uFF09\u5373\u53EF\u7EE7\u7EED\u4F7F\u7528\uFF0C\u6216\u5207\u6362\u5230\u5176\u4ED6\u5DF2\u5F00\u901A\u8D26\u53F7\u3002",
    bindEmailSub: "\u9A8C\u8BC1\u540E\uFF0C\u5F53\u524D\u5DF2\u5F00\u901A\u7684 Pro \u5C06\u5173\u8054\u81F3\u8BE5\u90AE\u7BB1\uFF0C\u6362\u7535\u8111\u6216\u591A\u7AEF\u53EF\u4E00\u952E\u6062\u590D",
    bindEmailUnlockedToast: "\u2713 %APP% Pro \u5DF2\u89E3\u9501\uFF01\u5EFA\u8BAE\u987A\u624B\u7ED1\u5B9A\u90AE\u7BB1\u4EE5\u4FBF\u591A\u53F0\u7535\u8111\u540C\u6B65",
    wechatPayNote: "%PRICE% \u4E00\u5E74 \xB7 \u5230\u671F\u4E0D\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    wechatPayProduct: "%APP% Pro \u4E00\u5E74",
    refundOrderNone: "\u5F53\u524D\u8D26\u53F7\u6CA1\u6709\u53EF\u81EA\u52A9\u5904\u7406\u7684\u8BA2\u5355\u3002"
  },
  en: {
    proEndsOn: "Access until {date} \xB7 does not renew"
  }
};
var PIECE_TEMPLATES = {
  zh: {
    accountSignedOutSub: "\u6309\u7BC7\u4ED8\u8D39 \xB7 \u6362\u7535\u8111\u767B\u5F55\u540C\u4E00\u90AE\u7BB1\u5373\u53EF\u7EE7\u7EED\u7528",
    accountSignedOutRestoreSub: "\u9A8C\u8BC1\u90AE\u7BB1\u4EE5\u540C\u6B65\u5DF2\u4ED8\u8D39\u7684\u5185\u5BB9",
    accountSync: "\u9A8C\u8BC1\u90AE\u7BB1\u540E\u81EA\u52A8\u540C\u6B65\u5DF2\u4ED8\u8D39\u7684\u5185\u5BB9",
    buyPro: "\u4ED8\u6B3E\u89E3\u9501\uFF08%PRICE%\uFF09",
    cardPayConfirming: "\u5DF2\u4ED8\u6B3E\uFF0C\u6B63\u5728\u89E3\u9501\u2026",
    cardPaySub: "\u652F\u4ED8\u5B8C\u6210\u540E\u8FD9\u91CC\u81EA\u52A8\u89E3\u9501",
    checkoutOpened: "\u8BF7\u5728\u5F39\u51FA\u7684\u7ED3\u8D26\u7A97\u53E3\u5B8C\u6210\u652F\u4ED8\uFF0C\u5B8C\u6210\u540E\u8FD9\u91CC\u81EA\u52A8\u89E3\u9501\u3002",
    locked: "\u300C{feature}\u300D\u9700\u8981\u4ED8\u6B3E\u89E3\u9501",
    phoneCodeSentMagic: "\u9A8C\u8BC1\u90AE\u4EF6\u5DF2\u53D1\u51FA\uFF01\u8FD8\u6CA1\u4ED8\u6B3E\u8BF7\u70B9\u90AE\u4EF6\u5185\u6309\u94AE\u4ED8\u6B3E\uFF0C\u4ED8\u6B3E\u540E\u672C\u7A97\u53E3\u81EA\u52A8\u89E3\u9501\uFF08\u65E0\u9700\u8F93\u9A8C\u8BC1\u7801\uFF09\uFF1B\u4ED8\u8FC7\u6B3E\u8BF7\u76F4\u63A5\u8F93\u5165 6 \u4F4D\u9A8C\u8BC1\u7801\u3002",
    phoneNotPro: "\u5DF2\u786E\u8BA4\u8BE5\u90AE\u7BB1\uFF0C\u5B83\u8FD8\u6CA1\u6709\u4ED8\u8FC7\u6B3E\u3002\u8BF7\u70B9\u521A\u624D\u6536\u5230\u7684\u90AE\u4EF6\u5185\u6309\u94AE\u4ED8\u6B3E\uFF0C\u4ED8\u6B3E\u540E\u672C\u7A97\u53E3\u4F1A\u81EA\u52A8\u89E3\u9501\uFF0C\u65E0\u9700\u91CD\u8F93\u9A8C\u8BC1\u7801\u3002",
    phoneSignInForPay: "\u7B2C 1 \u6B65\uFF1A\u9A8C\u8BC1\u90AE\u7BB1\u4EE5\u7ED1\u5B9A\u4ED8\u6B3E",
    phoneSignInForPaySub: "\u9A8C\u8BC1\u901A\u8FC7\u540E\u7ACB\u5373\u663E\u793A\u5FAE\u4FE1\u652F\u4ED8\u4E8C\u7EF4\u7801",
    phoneSignInSubMagic: "\u53D1\u9001\u90AE\u4EF6\u540E\u70B9\u51FB\u90AE\u4EF6\u5185\u6309\u94AE\u5373\u53EF\u4ED8\u6B3E\u6216\u540C\u6B65\uFF0C\u65E0\u9700\u5BC6\u7801",
    phoneVerifyAndPay: "\u9A8C\u8BC1\u5E76\u7EE7\u7EED\uFF08%PRICE%\uFF09",
    noProOnAccount: "\u6BCF\u7BC7 %PRICE%\uFF0C\u4ED8\u4E00\u6B21\u7528\u4E00\u5E74\uFF0C\u4E0D\u81EA\u52A8\u7EED\u8D39",
    pieceActive: "\u8FD9\u4E00\u7BC7\u5DF2\u89E3\u9501",
    pieceBadge: "\u5DF2\u89E3\u9501",
    pieceBadgeCount: "\u5DF2\u4ED8\u8D39 {count} \u7BC7",
    pieceBadgeNone: "\u8D26\u53F7",
    pieceLocked: "\u8FD9\u4E00\u7BC7\u8FD8\u6CA1\u6709\u89E3\u9501",
    pieceCount: "\u5DF2\u4ED8\u8D39 {count} \u7BC7",
    pieceNone: "\u8FD8\u6CA1\u6709\u4ED8\u8D39\u7684\u5185\u5BB9",
    proPerksTitle: "\u4ED8\u6B3E\u540E\u53EF\u4EE5",
    proPriceTag: "%PRICE% / \u7BC7",
    proSubtitle: "\u4ED8\u4E00\u6B21\uFF0C\u8FD9\u4E00\u7BC7\u4E00\u5E74\u5185\u4E0D\u9650\u6B21\u6570\uFF0C\u4E0D\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    proTitle: "\u89E3\u9501\u8FD9\u4E00\u7BC7",
    proUnlocked: "\u2713 \u5DF2\u4ED8\u6B3E\uFF0C\u8FD9\u4E00\u7BC7\u5DF2\u89E3\u9501",
    proEndsOn: "\u53EF\u7528\u5230 {date} \xB7 \u5230\u671F\u4E0D\u81EA\u52A8\u7EED\u8D39",
    paywallMore: "\u67E5\u770B\u5168\u90E8 {count} \u9879",
    refundOrder: "\u8054\u7CFB\u6211\u4EEC\u5904\u7406\u8BA2\u5355",
    refundOrderNone: "\u5F53\u524D\u8D26\u53F7\u6CA1\u6709\u53EF\u81EA\u52A9\u5904\u7406\u7684\u8BA2\u5355\u3002",
    signInAgainDetail: "\u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u4EE5\u7EE7\u7EED\u4F7F\u7528\u5DF2\u4ED8\u8D39\u7684\u5185\u5BB9",
    signInOpened: "\u8BF7\u5728\u9A8C\u8BC1\u7A97\u53E3\u5B8C\u6210\u767B\u5F55\uFF0C\u5DF2\u4ED8\u8D39\u7684\u5185\u5BB9\u5C06\u81EA\u52A8\u540C\u6B65\u3002",
    signInSecondary: "\u4ED8\u8FC7\u6B3E\uFF1F\u767B\u5F55\u540C\u6B65",
    trialEnded: "\u672A\u4ED8\u6B3E",
    trialExpired: "",
    trialExpiredSignedIn: "",
    trialExpiredNoAccount: "\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65\u5DF2\u4ED8\u8D39\u7684\u5185\u5BB9\u3002",
    trialExpiredNoPro: "\u8FD9\u4E2A\u90AE\u7BB1\u8FD8\u6CA1\u6709\u4E3A\u8FD9\u4E00\u7BC7\u4ED8\u8FC7\u6B3E\u3002\u8BF7\u70B9\u9A8C\u8BC1\u90AE\u4EF6\u91CC\u7684\u4ED8\u6B3E\u94FE\u63A5\uFF0C\u6216\u5207\u6362\u5230\u4ED8\u8FC7\u6B3E\u7684\u90AE\u7BB1\u3002",
    trialExpiredSignIn: "\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u4F1A\u6536\u5230\u4E00\u5C01\u90AE\u4EF6\uFF1A\u5728\u90AE\u4EF6\u91CC\u4ED8\u6B3E\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u89E3\u9501\uFF0C\u65E0\u9700\u8F93\u5165\u9A8C\u8BC1\u7801\uFF1B\u4ED8\u8FC7\u6B3E\u7684\u90AE\u7BB1\u8F93\u5165\u9A8C\u8BC1\u7801\u5373\u53EF\u767B\u5F55\u3002",
    bindEmailBadge: "\u5DF2\u89E3\u9501 \xB7 \u7A7A\u95F2\u65F6\u8BF7\u7ED1\u5B9A\u90AE\u7BB1",
    bindEmailPlanNote: " \xB7 \u5EFA\u8BAE\u7ED1\u5B9A\u90AE\u7BB1\u4EE5\u4FBF\u6362\u7535\u8111\u540C\u6B65",
    bindEmailSub: "\u9A8C\u8BC1\u540E\uFF0C\u4ED8\u8FC7\u7684\u6B3E\u4F1A\u5173\u8054\u5230\u8BE5\u90AE\u7BB1\uFF0C\u6362\u7535\u8111\u4E5F\u80FD\u6062\u590D",
    bindEmailUnlockedToast: "\u2713 \u5DF2\u4ED8\u6B3E\uFF0C\u8FD9\u4E00\u7BC7\u5DF2\u89E3\u9501\uFF01\u5EFA\u8BAE\u987A\u624B\u7ED1\u5B9A\u90AE\u7BB1\uFF0C\u6362\u7535\u8111\u4E5F\u80FD\u7528",
    wechatPayNote: "%PRICE% / \u7BC7 \xB7 \u4E00\u5E74\u6709\u6548 \xB7 \u4E0D\u81EA\u52A8\u7EED\u8D39%REFUND_SUB%",
    wechatPayProduct: "%APP%\uFF081 \u7BC7\uFF09",
    wechatPaySub: "\u5FAE\u4FE1\u626B\u4E00\u626B\u652F\u4ED8 \xB7 \u4ED8\u6B3E\u540E\u81EA\u52A8\u89E3\u9501",
    wechatPayTitle: "\u5FAE\u4FE1\u626B\u7801\u4ED8\u6B3E"
  },
  en: {
    accountSignedOutSub: "Pay per piece \xB7 Sign in with the same email on another computer",
    accountSignedOutRestoreSub: "Verify your email to sync what you paid for",
    accountSync: "Verify your email to sync what you paid for",
    buyPro: "Unlock (%PRICE%)",
    cardPayConfirming: "Paid. Unlocking\u2026",
    cardPaySub: "%PRICE% \xB7 Unlocks here automatically once paid",
    checkoutOpened: "Finish paying in the checkout window. This unlocks by itself afterwards.",
    locked: "\u201C{feature}\u201D is unlocked by paying",
    phoneCodeSentMagic: "Email sent. Not paid yet? Use the button in the email; this window unlocks by itself once paid. Already paid? Enter the 6-digit code.",
    phoneNotPro: "Email verified, but nothing has been paid for with it yet. Use the button in the email we sent; this window unlocks by itself once paid.",
    phoneSignInForPay: "Step 1: verify your email for the receipt",
    phoneSignInForPaySub: "Goes on to checkout (%PRICE%) once verified",
    phoneSignInSubMagic: "Use the button in the email to pay or sync, no password needed",
    phoneVerifyAndPay: "Verify & Continue (%PRICE%)",
    noProOnAccount: "%PRICE% each, paid once for a year, does not renew",
    pieceActive: "This one is unlocked",
    pieceBadge: "Unlocked",
    pieceBadgeCount: "{count} paid",
    pieceBadgeNone: "Account",
    pieceLocked: "This one is not unlocked yet",
    pieceCount: "{count} paid for",
    pieceNone: "Nothing paid for yet",
    proPerksTitle: "What you get",
    proPriceTag: "%PRICE%",
    proSubtitle: "One payment, unlimited use of this one for a year, does not renew%REFUND_SUB%",
    proTitle: "Unlock this one",
    proUnlocked: "\u2713 Paid and unlocked",
    proEndsOn: "Yours until {date} \xB7 does not renew",
    paywallMore: "See all {count}",
    refundOrder: "Get help with this order",
    refundOrderNone: "No self-service order was found on this account.",
    signInAgainDetail: "Your sign-in expired. Sign in again to keep using what you paid for",
    signInOpened: "Finish signing in; what you paid for syncs automatically.",
    signInSecondary: "Already paid? Sign in",
    trialEnded: "Not paid",
    trialExpired: "",
    trialExpiredSignedIn: "",
    trialExpiredNoAccount: "Open %APP% in a client that supports account sign-in to sync what you paid for.",
    trialExpiredNoPro: "This one has not been paid for with this email. Use the payment link in the verification email, or switch accounts.",
    trialExpiredSignIn: "Get a code to receive an email: pay from it and this unlocks by itself, no code needed. If you already paid with this email, enter the code to sign in.",
    bindEmailBadge: "Unlocked \xB7 link email later",
    bindEmailPlanNote: " \xB7 Link an email to use it on other computers",
    bindEmailSub: "Link your email so you can restore what you paid for on other computers",
    bindEmailUnlockedToast: "\u2713 Paid and unlocked! Link an email anytime to use it on other computers",
    wechatPayNote: "%PRICE% each \xB7 valid for a year \xB7 does not renew%REFUND_SUB%",
    wechatPayProduct: "%APP% (one)"
  }
};
var FREE_USES_TEMPLATES = {
  zh: {
    freeQuotaBadge: "\u514D\u8D39\u5269\u4F59 {remaining}/{total} \u6B21",
    freeQuotaLastBadge: "\u514D\u8D39\u6B21\u6570\u5DF2\u7528\u5B8C",
    freeQuotaEndedBadge: "\u514D\u8D39\u6B21\u6570\u5DF2\u7528\u5B8C",
    freeQuotaPlan: "\u514D\u767B\u5F55\u514D\u8D39\u4F7F\u7528\uFF08\u5269\u4F59 {remaining}/{total} \u6B21\uFF09",
    freeQuotaLastPlan: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u5168\u90E8\u5F00\u59CB",
    freeQuotaReadyDetail: "\u5185\u7F6E\u793A\u4F8B\u4E0D\u8BA1\u6B21\uFF1B\u5904\u7406\u4F60\u81EA\u5DF1\u7684\u5185\u5BB9\u53EF\u514D\u8D39\u4F7F\u7528 {total} \u6B21\uFF0C\u65E0\u9700\u767B\u5F55\u3002",
    freeQuotaDetail: "\u5904\u7406\u4F60\u81EA\u5DF1\u7684\u5185\u5BB9\u53EF\u514D\u8D39\u4F7F\u7528 {total} \u6B21\uFF0C\u65E0\u9700\u767B\u5F55\uFF0C\u8FD8\u5269 {remaining} \u6B21\u3002\u5185\u7F6E\u793A\u4F8B\u4E0D\u8BA1\u6B21\u3002",
    freeQuotaLastDetail: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u5168\u90E8\u5F00\u59CB\u3002\u6B63\u5728\u5904\u7406\u7684\u5185\u5BB9\u53EF\u4EE5\u7EE7\u7EED\u505A\u5B8C\u5E76\u5BFC\u51FA\uFF0C\u5904\u7406\u65B0\u5185\u5BB9\u9700\u8981\u5F00\u901A Pro\u3002",
    freeQuotaExpired: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09\u540E\u53EF\u7EE7\u7EED\u4F7F\u7528\uFF1B\u5DF2\u5F00\u901A\u8BF7\u76F4\u63A5\u767B\u5F55\u3002",
    freeQuotaExpiredSignedIn: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u53EF\u5F00\u901A Pro\uFF08%PRICE%%PER%%TRIAL_OFFER%\uFF09\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u5F00\u901A\u7684\u8D26\u53F7\u3002",
    freeQuotaExpiredSignIn: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u5DF2\u5F00\u901A Pro \u7684\u90AE\u7BB1\uFF0C\u8F93\u5165\u9A8C\u8BC1\u7801\u767B\u5F55\u540E\u5373\u53EF\u7EE7\u7EED\u4F7F\u7528\u3002",
    freeQuotaExpiredNoPro: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\uFF0C\u5F53\u524D\u8D26\u53F7\u6CA1\u6709 Pro\u3002\u8BF7\u5207\u6362\u5230\u5DF2\u5F00\u901A Pro \u7684\u8D26\u53F7\u3002",
    freeQuotaExpiredNoAccount: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u8BF7\u5728\u652F\u6301\u8D26\u53F7\u767B\u5F55\u7684\u5BA2\u6237\u7AEF\u4E2D\u540C\u6B65 Pro \u6743\u76CA\u3002"
  },
  en: {
    freeQuotaBadge: "Free: {remaining}/{total} left",
    freeQuotaLastBadge: "Free uses used up",
    freeQuotaPlan: "Free uses ({remaining}/{total} left)",
    freeQuotaLastPlan: "All {total} free uses started",
    freeQuotaReadyDetail: "The built-in example is always free. Use it on your own content {total} times, no sign-in needed.",
    freeQuotaDetail: "{total} free uses on your own content, no sign-in needed; {remaining} left. The built-in example does not count.",
    freeQuotaLastDetail: "All {total} free uses have started. You can finish and export what you are working on; new content needs Pro.",
    freeQuotaExpired: "You've used all {total} free uses. Get Pro (%PRICE%%PER%%TRIAL_OFFER%) to continue, or sign in if you already have it.",
    freeQuotaExpiredSignedIn: "You've used all {total} free uses. Get Pro (%PRICE%%PER%%TRIAL_OFFER%) or switch to an account that has it.",
    freeQuotaExpiredSignIn: "You've used all {total} free uses. If your email already has Pro, enter the code to sign in and continue.",
    freeQuotaExpiredNoPro: "You've used all {total} free uses and this account has no Pro. Switch to an account that has it.",
    freeQuotaExpiredNoAccount: "You've used all {total} free uses. Open %APP% in a client that supports account sign-in."
  }
};
var FREE_USES_LIFETIME_TEMPLATES = {
  zh: {
    freeQuotaExpired: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u5FAE\u4FE1\u626B\u7801\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\u540E\u7ACB\u5373\u53EF\u7528\uFF0C\u65E0\u9700\u5148\u767B\u5F55\uFF1B\u5DF2\u8D2D\u4E70\u8BF7\u767B\u5F55\u3002",
    freeQuotaExpiredSignedIn: "{total} \u6B21\u514D\u8D39\u4F7F\u7528\u5DF2\u7528\u5B8C\u3002\u53EF\u5F00\u901A Pro\uFF08%PRICE% \u7EC8\u8EAB\u4E70\u65AD%REFUND_TAG%\uFF09\uFF0C\u6216\u5207\u6362\u5230\u5DF2\u8D2D\u4E70\u7684\u8D26\u53F7\u3002"
  },
  en: {
    freeQuotaExpired: "You've used all {total} free uses. Get Pro (%PRICE% one-time%REFUND_TAG%) to continue, or sign in if you already purchased.",
    freeQuotaExpiredSignedIn: "You've used all {total} free uses. Get Pro (%PRICE% one-time%REFUND_TAG%) or switch to an account that has it."
  }
};
var stringMeta = /* @__PURE__ */ new WeakMap();
function accountStrings(facts, overrides = {}) {
  const cardPeriod = facts.cardBillingPeriod ?? (facts.billingPeriod ? "year" : "once");
  const subTrial = facts.subscriptionTrialDays ?? 7;
  const refundDays = 0;
  const table = (locale, price) => {
    const zh = locale === "zh";
    const isSub = zh ? Boolean(facts.billingPeriod) : cardPeriod !== "once";
    const texts = { ...TEMPLATES[locale], ...SUBSCRIPTION_TEMPLATES[locale] };
    if (!isSub)
      Object.assign(texts, LIFETIME_TEMPLATES[locale]);
    if (facts.trialKind === "usage") {
      const [calendar, usage] = USAGE_ENDED[locale];
      for (const key of Object.keys(texts)) {
        if (texts[key].startsWith(calendar))
          texts[key] = usage + texts[key].slice(calendar.length);
      }
      Object.assign(texts, USAGE_TEMPLATES[locale]);
    }
    if (!facts.trialPeriod && facts.trialDays === 0) {
      Object.assign(texts, isSub ? NO_LOCAL_TRIAL_TEMPLATES[locale] : LIFETIME_NO_LOCAL_TRIAL_TEMPLATES[locale]);
    }
    if (facts.freeUses)
      Object.assign(texts, FREE_USES_TEMPLATES[locale], !isSub && FREE_USES_LIFETIME_TEMPLATES[locale]);
    if (facts.passPeriod === "year") {
      if (zh) {
        for (const key of Object.keys(texts))
          for (const [lifetime, year] of PASS_WORDING_ZH)
            texts[key] = texts[key].replaceAll(lifetime, year);
      }
      if (!zh && !isSub) {
        for (const key of Object.keys(texts))
          for (const [lifetime, year] of PASS_WORDING_EN)
            texts[key] = texts[key].replaceAll(lifetime, year);
        Object.assign(texts, PASS_ONCE_EN);
      }
      Object.assign(texts, PASS_TEMPLATES[locale]);
    }
    if (facts.pieces)
      Object.assign(texts, PIECE_TEMPLATES[locale]);
    Object.assign(texts, overrides[locale]);
    if (facts.trialPeriod === "month") {
      const restore = zh ? "\u8BF7\u767B\u5F55\u5DF2\u5F00\u901A Pro \u7684\u8D26\u53F7\u3002" : "Sign in with an account that has Pro.";
      for (const key of Object.keys(texts)) {
        if (key.startsWith("trialExpired"))
          texts[key] = restore;
      }
      if (zh && facts.passPeriod === "year")
        texts.paywallAssure = "\u5FAE\u4FE1\u626B\u7801\u652F\u4ED8\uFF0C\u4E00\u6B21\u4ED8\u6B3E\u4F7F\u7528\u4E00\u5E74\uFF0C\u4E0D\u81EA\u52A8\u7EED\u8D39";
    }
    if (zh && facts.billingPeriod === "year") {
      texts.paywallAssure = "\u9A8C\u8BC1\u90AE\u7BB1\u540E\u4F7F\u7528\u5FAE\u4FE1\u7B7E\u7EA6\uFF0C\u6BCF\u5E74\u81EA\u52A8\u7EED\u8D39\uFF0C\u53EF\u968F\u65F6\u53D6\u6D88";
      for (const key of Object.keys(texts))
        texts[key] = texts[key].replaceAll("\u8FDE\u7EED\u5305\u6708", "\u8FDE\u7EED\u5305\u5E74").replaceAll("\u6BCF\u6708\u81EA\u52A8\u7EED\u8D39", "\u6BCF\u5E74\u81EA\u52A8\u7EED\u8D39");
    }
    const per = zh ? facts.billingPeriod === "year" ? " / \u5E74" : isSub ? " / \u6708" : "" : !isSub ? "" : cardPeriod === "year" ? " / year" : " / month";
    const offer = isSub && subTrial > 0 ? zh ? `\uFF0C\u65B0\u7528\u6237\u514D\u8D39\u8BD5\u7528 ${subTrial} \u5929` : `, ${subTrial}-day free trial for new subscribers` : "";
    const lead = isSub && subTrial > 0 ? zh ? `\u65B0\u7528\u6237\u514D\u8D39\u8BD5\u7528 ${subTrial} \u5929\uFF1B\u4E4B\u540E` : `${subTrial}-day free trial for new subscribers. ` : "";
    const note = isSub && subTrial > 0 ? zh ? `\u65B0\u7528\u6237\u514D\u8D39\u8BD5\u7528 ${subTrial} \u5929 \xB7 ` : `${subTrial}-day free trial \xB7 ` : "";
    const refundTag = "";
    const refundSub = "";
    const refundNote = zh ? "\u6C38\u4E45\u6709\u6548 \xB7 \u65E0\u81EA\u52A8\u7EED\u8D39" : "Lifetime access \xB7 No renewal";
    const effectiveRefundDays = String(refundDays);
    return Object.fromEntries(Object.entries(texts).map(([key, text2]) => [
      key,
      text2.replaceAll("%APP%", facts.appName).replaceAll("%PRICE%", price).replaceAll("%TRIAL_DAYS%", String(facts.trialDays)).replaceAll("%PER%", per).replaceAll("%TRIAL_OFFER%", offer).replaceAll("%TRIAL_LEAD%", lead).replaceAll("%TRIAL_NOTE%", note).replaceAll("%REFUND_DAYS%", effectiveRefundDays).replaceAll("%REFUND_TAG%", refundTag).replaceAll("%REFUND_SUB%", refundSub).replaceAll("%REFUND_NOTE%", refundNote)
    ]));
  };
  const out = { zh: table("zh", facts.priceZh), en: table("en", facts.priceEn) };
  stringMeta.set(out, { facts, overrides });
  return out;
}
function applyLivePricingToStrings(target, pricing, fallbackFacts, fallbackOverrides) {
  const meta = stringMeta.get(target);
  const baseFacts = meta?.facts ?? fallbackFacts;
  if (!baseFacts)
    return false;
  const baseOverrides = meta?.overrides ?? fallbackOverrides ?? {};
  const nextFacts = {
    ...baseFacts,
    priceZh: pricing.priceZh || baseFacts.priceZh,
    priceEn: pricing.priceEn ?? baseFacts.priceEn,
    billingPeriod: pricing.billingPeriod,
    passPeriod: pricing.passPeriod,
    cardBillingPeriod: pricing.cardBillingPeriod ?? (pricing.billingPeriod ? "year" : "once"),
    subscriptionTrialDays: pricing.trialDays ?? 0,
    refundDays: pricing.refundDays ?? 0
  };
  const nextOverrides = {
    ...baseOverrides.zh || pricing.copy?.zh ? { zh: { ...baseOverrides.zh, ...pricing.copy?.zh } } : {},
    ...baseOverrides.en || pricing.copy?.en ? { en: { ...baseOverrides.en, ...pricing.copy?.en } } : {}
  };
  const rebuilt = accountStrings(nextFacts, nextOverrides);
  Object.assign(target.zh, rebuilt.zh);
  Object.assign(target.en, rebuilt.en);
  stringMeta.set(target, { facts: nextFacts, overrides: baseOverrides });
  return true;
}
function hasDomesticPrice(source) {
  const facts = stringMeta.get(source)?.facts;
  if (facts)
    return Boolean(facts.priceZh.trim());
  return Boolean(source.zh?.proPriceTag && /\d/.test(source.zh.proPriceTag));
}
function defaultProductUrl(source) {
  const appName = typeof source === "string" ? source : stringMeta.get(source)?.facts.appName;
  if (!appName)
    return void 0;
  const normalized = appName.trim().toLowerCase();
  const matched = YUNFAN_PRODUCTS.find((p) => p.name.toLowerCase() === normalized || p.id === normalized);
  if (!matched || matched.id === "planvas" || matched.id === "bothpage")
    return void 0;
  return {
    zh: `https://www.zhiyuanv.com/${matched.id}.html`,
    en: `https://www.zhiyuanv.com/${matched.id}.html?lang=en`
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/account-host.js
var PopupBlockedError = class extends Error {
  url;
  constructor(message, url) {
    super(message);
    this.url = url;
    this.name = "PopupBlockedError";
  }
};
function popupFallbackUrl(error) {
  return error instanceof PopupBlockedError ? error.url : void 0;
}
var AccountRequestError = class extends Error {
  status;
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "AccountRequestError";
  }
};
var HTTPS = /^https:\/\//i;
function createAccountHost(given) {
  const openUrl = given.openUrl ?? editorOpener();
  const options = { ...given, ...openUrl && { openUrl } };
  const account = options.accountMode ?? "purchase";
  const query = new URLSearchParams(options.query);
  if (options.hostName)
    query.set("host", options.hostName);
  if (account !== "purchase")
    query.set("account", "restore");
  const address = (path, extraQuery) => {
    const merged = new URLSearchParams(query);
    if (extraQuery) {
      for (const [k, v] of Object.entries(extraQuery))
        merged.set(k, v);
    }
    return options.base + path + (merged.size ? `?${merged}` : "");
  };
  const locale = () => options.locale ? { locale: options.locale() } : {};
  async function request(path, body, extraQuery) {
    const send = options.fetch ?? globalThis.fetch;
    const res = await send(address(path, extraQuery), {
      method: body ? "POST" : "GET",
      headers: { ...options.headers, ...body && { "content-type": "application/json" } },
      ...body && { body: JSON.stringify(body) }
    });
    const answer = await res.json().catch(() => ({}));
    if (!res.ok)
      throw new AccountRequestError(typeof answer.error === "string" ? answer.error : `HTTP ${res.status}`, res.status);
    return answer;
  }
  const license = () => request("state");
  const listeners = /* @__PURE__ */ new Set();
  let events;
  let pushed = 0;
  const tell = (state) => listeners.forEach((listener) => listener(state));
  const ask = () => {
    const before = pushed;
    void license().then((state) => {
      if (pushed === before)
        tell(state);
    }).catch(() => {
    });
  };
  const onFocus = ask;
  const hidden = () => typeof document !== "undefined" && document.hidden;
  function disconnect() {
    events?.close();
    events = void 0;
  }
  function connect() {
    const Source = options.EventSource === void 0 ? globalThis.EventSource : options.EventSource;
    if (!Source || events)
      return;
    events = new Source(address("events"));
    events.addEventListener("license", (event) => {
      try {
        const state = JSON.parse(event.data);
        pushed++;
        tell(state);
      } catch {
      }
    });
  }
  const onVisibility = () => {
    if (hidden())
      return disconnect();
    if (!events) {
      connect();
      ask();
    }
  };
  const onPageShow = (event) => {
    if (event.persisted && listeners.size) {
      startListening();
      ask();
    }
  };
  function stopListening() {
    disconnect();
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", stopListening);
      window.removeEventListener("pageshow", onPageShow);
    }
    if (typeof document !== "undefined")
      document.removeEventListener("visibilitychange", onVisibility);
  }
  function startListening() {
    if (!hidden())
      connect();
    if (typeof window !== "undefined") {
      window.addEventListener("focus", onFocus);
      window.addEventListener("pagehide", stopListening);
      window.addEventListener("pageshow", onPageShow);
    }
    if (typeof document !== "undefined")
      document.addEventListener("visibilitychange", onVisibility);
  }
  async function checkout(mode) {
    const blocked = (url) => new PopupBlockedError(options.popupBlockedMessage ?? "popup blocked", url);
    if (options.open === "local") {
      const { url, opened } = await request("checkout", { mode, ...locale(), open: true });
      if (opened)
        return;
      if (options.openUrl)
        return options.openUrl(url);
      if (!window.open(url, "_blank", "noopener,noreferrer"))
        throw blocked(url);
      return;
    }
    if (options.openUrl) {
      const { url } = await request("checkout", { mode, ...locale() });
      return options.openUrl(url);
    }
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      const { url, opened } = await request("checkout", { mode, ...locale(), open: true });
      if (!opened)
        throw blocked(url);
      return;
    }
    tab.opener = null;
    try {
      const { url } = await request("checkout", { mode, ...locale() });
      tab.location.replace(url);
    } catch (error) {
      tab.close();
      throw error;
    }
  }
  function openExternalUrl(url) {
    if (!HTTPS.test(url))
      return;
    if (options.openUrl)
      void Promise.resolve(options.openUrl(url)).catch(() => {
      });
    else
      window.open(url, "_blank", "noopener,noreferrer");
  }
  async function orderPro(opts) {
    let result;
    try {
      const loc = opts?.locale ? { locale: opts.locale, paymentLocale: opts.locale } : locale();
      result = (await request("order-pro", { ...loc, ...opts?.prepared && { prepared: true } })).result;
    } catch (error) {
      if (!(error instanceof AccountRequestError) || error.status !== 501)
        throw error;
      if (opts?.prepared)
        throw error;
      await checkout("buy");
      return { status: "redirect", url: "about:blank" };
    }
    return result;
  }
  const unavailable = () => ({ result: { ok: false, reason: "unavailable" } });
  const phoneSignIn = {
    send: async (phone) => (await request("phone-send", { phone, ...locale() }).catch(unavailable)).result,
    verify: async (phone, code, wechatTransactionId) => (await request("phone-verify", {
      phone,
      code,
      ...wechatTransactionId && { wechatTransactionId },
      ...locale()
    }).catch(unavailable)).result
  };
  const feedback = {
    list: (opts) => request("feedback", void 0, opts?.live ? { live: "1" } : void 0),
    get: async (id) => (await request("feedback-thread", void 0, { id })).ticket,
    submit: async (input) => (await request("feedback", input)).ticket,
    reply: async (id, input) => (await request("feedback-reply", { id, ...input })).ticket,
    async openReview() {
      const { url, opened } = await request("review-open", { open: options.open === "local" });
      if (!opened && url)
        openExternalUrl(url);
    }
  };
  const askPromo = async (form, placement, seenMs) => promoAnswer(await request("promo", { form, ...placement && { placement }, ...seenMs !== void 0 && { seenMs } }).catch(() => void 0));
  return {
    capabilities: { account },
    license,
    checkout,
    // Only where buying is possible: the account UI takes the method's presence as "orders can be placed in the panel".
    ...account === "purchase" && { orderPro },
    ...options.appleIap && { appleIap: options.appleIap },
    openExternalUrl,
    phoneSignIn,
    feedback,
    async signOut() {
      await request("signout", {});
    },
    async cancelSubscription() {
      return (await request("subscription-cancel", {})).result;
    },
    async refundOrder() {
      return (await request("refund-order", {})).result;
    },
    onLicenseChange(listener) {
      if (!listeners.size)
        startListening();
      listeners.add(listener);
      return () => {
        if (listeners.delete(listener) && !listeners.size)
          stopListening();
      };
    },
    track(event) {
      void request("track", { event }).catch(() => {
      });
    },
    paywallPromo: async () => (await askPromo("inline", PROMO_PAYWALL_PLACEMENT)).item,
    nextPromo: async (form, placement) => (await askPromo(form, placement)).item,
    askPromo,
    async moreTools() {
      return (await request("promo-tools", {}).catch(() => void 0))?.tools;
    },
    async promoPreference(value) {
      return (await request("promo-preference", { value })).value;
    },
    promoEvent(id, event, form, view) {
      void request("promo-event", { id, event, form, view }).catch(() => {
      });
    },
    disablePromo() {
      void request("promo-off", {}).catch(() => {
      });
    },
    close() {
      listeners.clear();
      stopListening();
    }
  };
}
function createAccountUi(options) {
  const locale = typeof options.locale === "function" ? options.locale : () => options.locale;
  const tLocale = (loc, key, vars = {}) => (options.strings[loc][key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
  const t = (key, vars = {}) => tLocale(locale(), key, vars);
  const ui = {
    t,
    tLocale,
    hasDomesticWechat: () => hasDomesticPrice(options.strings),
    applyI18n(root) {
      root.querySelectorAll("[data-i18n]").forEach((el2) => {
        el2.textContent = t(el2.dataset.i18n);
      });
      root.querySelectorAll("[data-i18n-title]").forEach((el2) => {
        el2.title = t(el2.dataset.i18nTitle);
      });
      root.querySelectorAll("[data-i18n-aria]").forEach((el2) => el2.setAttribute("aria-label", t(el2.dataset.i18nAria)));
      root.querySelectorAll("[data-i18n-placeholder]").forEach((el2) => {
        el2.placeholder = t(el2.dataset.i18nPlaceholder);
      });
    },
    locale,
    dateTag: options.dateTag ?? (() => locale() === "zh" ? "zh-CN" : "en-US"),
    cardAmountCents: options.cardAmountCents,
    features: options.features,
    ...options.applePrice && { applePrice: options.applePrice },
    ...(options.productUrl ?? defaultProductUrl(options.strings)) && {
      productUrl: options.productUrl ?? defaultProductUrl(options.strings)
    },
    ...options.bundleUrl && { bundleUrl: options.bundleUrl },
    popupFallbackUrl,
    applyPricing(pricing) {
      applyLivePricingToStrings(options.strings, pricing);
      if (typeof pricing.priceCents === "number" && pricing.priceCents > 0) {
        this.cardAmountCents = pricing.priceCents;
      }
    }
  };
  return ui;
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/promo-welcome.js
var WELCOME_AFTER_MS = 2e3;
var STEP_MS = 250;
var EDGE = 10;
var shown = (selector) => {
  const element = document.querySelector(selector);
  return Boolean(element && !element.hidden);
};
function createPromoWelcome(host, options) {
  const { form } = options;
  const afterMs = options.afterMs ?? WELCOME_AFTER_MS;
  const step = Math.min(STEP_MS, Math.max(1, afterMs));
  let timer;
  let asking;
  let layer;
  let undo;
  let over = false;
  const free = () => !document.hidden && !shown("#upgrade") && !shown("#account-panel") && !options.covered?.();
  const close = () => {
    if (!layer)
      return;
    undo?.();
    layer.remove();
    layer = void 0;
    options.onChange?.(false);
  };
  const draw = (item) => {
    over = true;
    const box = document.createElement("div");
    box.className = "yf-promo-welcome";
    box.addEventListener("keydown", (event) => event.stopPropagation());
    document.body.append(box);
    layer = box;
    const place = () => {
      const bar = (options.below ?? (() => document.querySelector("#bar")))()?.getBoundingClientRect();
      const under = bar && bar.height > 0 ? Math.max(0, bar.bottom) : 0;
      const room = window.innerHeight - box.offsetHeight - EDGE;
      box.style.top = `${Math.max(EDGE, Math.min(under + EDGE, room))}px`;
    };
    showPromo(box, {
      item,
      // A card in every host: a row is easily missed.
      form: "popup",
      labels: (typeof options.labels === "function" ? options.labels() : options.labels) ?? promoLabels(),
      onEvent: (event, view) => {
        host.promoEvent(item.id, event, form, ...view ? [view] : []);
        if (event === "visible")
          return;
        if (event !== "shown")
          queueMicrotask(close);
      },
      open: (url) => host.openExternalUrl(url)
    });
    place();
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    undo = () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
    options.onChange?.(true);
  };
  const ask = async () => {
    const { item } = await host.askPromo(form, PROMO_WELCOME_PLACEMENT).catch(() => ({}));
    while (item && !over && !free())
      await new Promise((done) => window.setTimeout(done, step));
    if (item && !over)
      draw(item);
  };
  const stop = () => {
    over = true;
    window.clearTimeout(timer);
    close();
  };
  if (options.signal?.aborted)
    over = true;
  else
    options.signal?.addEventListener("abort", stop, { once: true });
  return {
    start() {
      window.clearTimeout(timer);
      if (over || asking)
        return;
      let seen = 0;
      const look = () => {
        if (over)
          return;
        if (seen >= afterMs) {
          asking = ask().finally(() => {
            asking = void 0;
          });
          return;
        }
        timer = window.setTimeout(() => {
          seen = !over && free() ? seen + step : 0;
          look();
        }, step);
      };
      look();
    },
    showing: () => Boolean(layer),
    settled: async () => {
      await asking;
    },
    stop
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/promo-moments.js
var VIEW_TIMINGS = { viewedMs: 5e3, busyRetryMs: 1e3, busyGiveUpMs: 10 * 6e4 };
function createViewWatch(options) {
  const timings = { ...VIEW_TIMINGS, ...options.timings };
  const visible = options.visible ?? (() => !document.hidden);
  let timer;
  let views = 0;
  return {
    opened() {
      window.clearTimeout(timer);
      const view = ++views;
      let seenMs = 0;
      let busySince;
      const wait = (ms) => {
        timer = window.setTimeout(() => void viewed(ms), ms);
      };
      const viewed = async (waited) => {
        if (view !== views)
          return;
        if (!visible()) {
          seenMs = 0;
          wait(timings.viewedMs);
          return;
        }
        seenMs += waited;
        const free = options.free();
        if (!free) {
          busySince ??= Date.now();
          if (Date.now() - busySince < timings.busyGiveUpMs) {
            wait(timings.busyRetryMs);
            return;
          }
        }
        const answer = await options.ask(seenMs, free).catch(() => void 0);
        if (answer?.retryInMs && view === views)
          wait(answer.retryInMs);
      };
      wait(timings.viewedMs);
    },
    cancel() {
      views++;
      window.clearTimeout(timer);
    }
  };
}
var EDITABLE = 'textarea, select, input:not([type="button"]):not([type="checkbox"]):not([type="radio"]), [contenteditable]:not([contenteditable="false"])';
var shown2 = (selector) => {
  const element = document.querySelector(selector);
  return Boolean(element && !element.hidden);
};
function createPromoMoments(host, options) {
  const { slot, form } = options;
  let turn = 0;
  let remove;
  const asked = /* @__PURE__ */ new Set();
  let viewing;
  const typing = () => {
    const focused = document.activeElement;
    return Boolean(focused?.matches(EDITABLE) && !slot.contains(focused));
  };
  const welcome = options.welcome === false ? void 0 : createPromoWelcome(host, {
    form,
    labels: options.labels,
    signal: options.signal,
    afterMs: options.timings?.welcomeMs,
    ...options.welcome
  });
  const free = () => slot.isConnected && !document.hidden && !slot.childElementCount && !welcome?.showing() && !shown2("#upgrade") && !shown2("#account-panel") && !typing() && !options.busy?.();
  const draw = (item) => {
    const take = showPromo(slot, {
      item,
      form,
      labels: (typeof options.labels === "function" ? options.labels() : options.labels) ?? promoLabels(),
      onEvent: (event, view) => {
        host.promoEvent(item.id, event, form, ...view ? [view] : []);
        if (event === "visible")
          return;
        if (event !== "shown")
          queueMicrotask(() => {
            if (remove === take)
              remove = void 0;
            options.onChange?.(false);
          });
      },
      open: (url) => host.openExternalUrl(url)
    });
    remove = take;
    options.onChange?.(true);
  };
  const watch = createViewWatch({
    free,
    timings: options.timings,
    async ask(seenMs, isFree) {
      await welcome?.settled();
      const key = viewing;
      if (!isFree || key === void 0 || asked.has(key))
        return;
      const mine = turn;
      const answer = await host.askPromo(form, PROMO_VIEW_PLACEMENT, seenMs);
      if (answer.retryInMs)
        return answer;
      asked.add(key);
      if (answer.item && mine === turn && key === viewing && free())
        draw(answer.item);
      return answer;
    }
  });
  const dismiss = () => {
    turn++;
    viewing = void 0;
    watch.cancel();
    const take = remove;
    remove = void 0;
    if (take) {
      take();
      options.onChange?.(false);
    }
  };
  options.signal?.addEventListener("abort", dismiss, { once: true });
  welcome?.start();
  return {
    async done(placement) {
      if (!free())
        return false;
      const mine = ++turn;
      await welcome?.settled();
      if (mine !== turn || !free())
        return false;
      const { item } = await host.askPromo(form, placement).catch(() => ({}));
      if (!item || mine !== turn || !free())
        return false;
      draw(item);
      return true;
    },
    opened(key) {
      viewing = key;
      welcome?.start();
      if (asked.has(key))
        watch.cancel();
      else
        watch.opened();
    },
    closed() {
      viewing = void 0;
      watch.cancel();
    },
    dismiss
  };
}

// ../../../../../../../Workspace/yunfan-reco-1230/packages/kit-web/dist/demo.js
var TEXT = {
  zh: {
    purchase: { badge: "\u793A\u4F8B", hint: "\u8FD9\u662F\u5185\u7F6E\u793A\u4F8B\u7684\u7ED3\u679C\u3002\u5F00\u901A Pro \u540E\u53EF\u7528\u4E8E\u4F60\u81EA\u5DF1\u7684\u5185\u5BB9\u3002", action: "\u5F00\u901A Pro" },
    restore: { badge: "\u793A\u4F8B", hint: "\u8FD9\u662F\u5185\u7F6E\u793A\u4F8B\u7684\u7ED3\u679C\u3002\u767B\u5F55\u5DF2\u5F00\u901A Pro \u7684\u8D26\u53F7\u540E\u53EF\u7528\u4E8E\u4F60\u81EA\u5DF1\u7684\u5185\u5BB9\u3002", action: "\u767B\u5F55" },
    precomputed: "\u8FD9\u662F\u5185\u7F6E\u793A\u4F8B\u9884\u5148\u7B97\u597D\u7684\u7ED3\u679C\u3002"
  },
  en: {
    purchase: { badge: "Example", hint: "This is the result of the built-in example. Get Pro to run it on your own content.", action: "Get Pro" },
    restore: { badge: "Example", hint: "This is the result of the built-in example. Sign in to an account with Pro to run it on your own content.", action: "Sign in" },
    precomputed: "This is the stored result of the built-in example."
  }
};
function demoNoteText(options) {
  const table = TEXT[options.locale];
  const base = table[options.mode ?? "purchase"];
  const first = options.locale === "zh" ? "\u8FD9\u662F\u5185\u7F6E\u793A\u4F8B\u7684\u7ED3\u679C\u3002" : "This is the result of the built-in example.";
  const hint = options.precomputed ? table.precomputed + base.hint.slice(first.length) : base.hint;
  return { badge: base.badge, hint, action: base.action, ...options.text };
}
var NOTE_CLASS = "yunfan-demo-note";
function showDemoNote(slot, options) {
  clearDemoNote(slot);
  const text2 = demoNoteText(options);
  const doc = slot.ownerDocument;
  const note = doc.createElement("div");
  note.className = NOTE_CLASS;
  note.setAttribute("role", "note");
  note.dataset.demoNote = options.precomputed ? "precomputed" : "computed";
  const badge = doc.createElement("span");
  badge.className = "yunfan-demo-badge";
  badge.textContent = text2.badge;
  const hint = doc.createElement("span");
  hint.className = "yunfan-demo-hint";
  hint.textContent = text2.hint;
  note.append(badge, hint);
  if (options.onUpgrade && text2.action) {
    const action = doc.createElement("button");
    action.type = "button";
    action.className = "yunfan-demo-action";
    action.textContent = text2.action;
    action.addEventListener("click", () => options.onUpgrade?.());
    note.append(action);
  }
  slot.prepend(note);
  return () => note.remove();
}
function clearDemoNote(slot) {
  for (const old of slot.querySelectorAll(`:scope > .${NOTE_CLASS}`))
    old.remove();
}

// src/core/paths.ts
var HTTP_METHODS = /* @__PURE__ */ new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
function isHttpMethod(raw) {
  return HTTP_METHODS.has(raw);
}

// src/core/http-file.ts
var VERB_LINE = /^([A-Z][A-Za-z-]*)\s+(\S.*?)(?:\s+HTTP\/[\d.]+)?$/;
var KNOWN_VERBS = /^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT|LOCK|UNLOCK|PROPFIND|PROPPATCH|COPY|MOVE|MKCOL|MKCALENDAR|ACL|SEARCH|LIST|SSE|EVENTSOURCE|GRAPHQL|WS|WSS|WEBSOCKET|GRPC|MQTT|AMQP|RSOCKET)$/i;
var BARE_URL = /^(?:https?:\/\/|\/(?!\/)|\{\{|localhost\b|\d{1,3}(?:\.\d{1,3}){3}|[\w-]+(?:\.[\w-]+)+(?:[:/]|$))\S*$/i;
var HEADER = /^([A-Za-z0-9!#$%&'*+.^_`|~-]+)\s*:\s*(.*)$/;
var VARIABLE = /^@([^\s=]+)\s*=\s*(.*)$/;
var META = /^(?:#+|\/\/+)\s*@([\w-]+)\s*=?\s*(.*)$/;
function split(text2) {
  const lines = text2.replace(/^\uFEFF/, "").split(/\r?\n/);
  const requests = [];
  const vars = /* @__PURE__ */ new Map();
  let at = 0;
  while (at <= lines.length) {
    let title;
    const sep = at < lines.length ? /^#{3,}\s*(.*?)\s*$/.exec(lines[at]) : null;
    if (sep) {
      title = sep[1].replace(/#+$/, "").trim() || void 0;
      at++;
    }
    let end = at;
    while (end < lines.length && !/^#{3,}(?:\s|$|[^#])/.test(lines[end])) end++;
    const one = readBlock(lines, at, end, vars);
    if (one) requests.push({ ...one, ...title && { title } });
    if (end >= lines.length) break;
    at = end;
  }
  return { requests, vars };
}
function skipScript(lines, i, end) {
  const line2 = lines[i].trim();
  const close = /^[<>]\s*\{%/.test(line2) ? /%\}\s*$/ : /^\{\{(?:[@+]\w*)?\s*$/.test(line2) ? /^\s*\}\}\s*$/ : void 0;
  if (!close) return void 0;
  for (let k = i; k < end; k++) if (close.test(lines[k]) && (k > i || /%\}\s*$/.test(lines[k]))) return k + 1;
  return end;
}
function readBlock(lines, start, end, vars) {
  let name;
  let noRedirect = false;
  let i = start;
  const meta = (line3) => {
    const m = META.exec(line3);
    if (!m) return;
    if (m[1].toLowerCase() === "name" && m[2]) name = m[2].trim();
    if (/^no-redirect$/i.test(m[1])) noRedirect = true;
  };
  for (; i < end; i++) {
    const line3 = lines[i].trim();
    if (!line3) continue;
    const after = skipScript(lines, i, end);
    if (after !== void 0) {
      i = after - 1;
      continue;
    }
    if (/^(?:#|\/\/)/.test(line3)) {
      meta(line3);
      continue;
    }
    const v = VARIABLE.exec(line3);
    if (!v) break;
    vars.set(v[1], v[2].trim().replace(/\\n/g, "\n"));
    if (v[1].toLowerCase() === "name") name = v[2].trim();
  }
  if (i >= end) return void 0;
  const first = lines[i].trim();
  const line2 = i + 1;
  const base = { ...name && { name }, line: line2, noRedirect, graphql: false };
  if (/^curl(?:\.exe)?\s/i.test(first)) return { ...base, ...readCurl(lines.slice(i, end).join("\n")) };
  const verb = VERB_LINE.exec(first);
  const named = verb && KNOWN_VERBS.test(verb[1]) ? verb[1].toUpperCase() : void 0;
  if (!named && !BARE_URL.test(first.replace(/\s+HTTP\/[\d.]+$/, ""))) return void 0;
  let method = named ?? "GET";
  let url = named ? verb[2] : first.replace(/\s+HTTP\/[\d.]+$/, "");
  const headers = [];
  let graphql = false;
  let problem;
  if (method === "SSE" || method === "EVENTSOURCE") {
    method = "GET";
    headers.push(["Accept", "text/event-stream"]);
  } else if (method === "GRAPHQL") {
    method = "POST";
    graphql = true;
  } else if (!isHttpMethod(method)) problem = { code: "method", detail: method };
  for (i++; i < end && /^\s*[?&]|^\s+\//.test(lines[i]); i++) url += lines[i].trim();
  url = url.replace(/\s+HTTP\/[\d.]+$/, "");
  for (; i < end; i++) {
    const text2 = lines[i].trim();
    if (!text2) {
      i++;
      break;
    }
    if (/^(?:#|\/\/)/.test(text2)) {
      meta(text2);
      continue;
    }
    const h = HEADER.exec(text2);
    if (!h) break;
    if (/^x-request-type$/i.test(h[1]) && /^graphql$/i.test(h[2])) graphql = true;
    else headers.push([h[1], h[2]]);
  }
  const body = [];
  for (; i < end; i++) {
    const raw = lines[i];
    const after = skipScript(lines, i, end);
    if (after !== void 0) {
      i = after - 1;
      continue;
    }
    if (/^(?:>{1,2}!?\s+\S|<>\s+\S|\?\?\s)/.test(raw)) continue;
    const file = /^<(?:@\w*)?\s+(\S.*)$/.exec(raw);
    if (file) problem ??= { code: "bodyFile", detail: file[1].trim() };
    body.push(raw);
  }
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body.at(-1).trim()) body.pop();
  return { ...base, noRedirect, ...name && { name }, method, url, headers, body, graphql, ...problem && { problem } };
}
function readCurl(command) {
  const args = shellWords(command).slice(1);
  let method;
  let url = "";
  const headers = [];
  const data = [];
  let query = false;
  let json = false;
  let problem;
  const WITH_VALUE = /^-(?:[XHdubAeFomxTcKwCrYyzEQtP])$/;
  const LONG_VALUE = /^--(?:request|header|data(?:-raw|-ascii|-binary|-urlencode)?|json|user|cookie|user-agent|referer|form(?:-string)?|url|output|max-time|connect-timeout|proxy|upload-file|cacert|cert|key|resolve|retry|write-out|cookie-jar|config)$/;
  for (let i = 0; i < args.length; i++) {
    let flag = args[i];
    let value;
    if (!flag.startsWith("-") || flag === "-") {
      url ||= flag;
      continue;
    }
    if (/^--[\w-]+=/.test(flag)) [flag, value] = [flag.slice(0, flag.indexOf("=")), flag.slice(flag.indexOf("=") + 1)];
    else if (/^-[A-Za-z]./.test(flag) && WITH_VALUE.test(flag.slice(0, 2))) [flag, value] = [flag.slice(0, 2), flag.slice(2)];
    if (value === void 0 && (WITH_VALUE.test(flag) || LONG_VALUE.test(flag))) value = args[++i] ?? "";
    switch (flag) {
      case "-X":
      case "--request":
        method = value.toUpperCase();
        break;
      case "-H":
      case "--header": {
        const h = HEADER.exec(value.trim());
        if (h) headers.push([h[1], h[2]]);
        break;
      }
      case "--json":
        json = true;
        data.push(value);
        break;
      case "-d":
      case "--data":
      case "--data-ascii":
      case "--data-binary":
        if (value.startsWith("@")) problem = { code: "bodyFile", detail: value.slice(1) };
        data.push(value);
        break;
      case "--data-raw":
        data.push(value);
        break;
      case "--data-urlencode": {
        const eq = value.indexOf("=");
        data.push(eq < 0 ? encodeURIComponent(value) : `${value.slice(0, eq + 1)}${encodeURIComponent(value.slice(eq + 1))}`);
        break;
      }
      case "-F":
      case "--form":
      case "--form-string":
        problem = { code: "form", detail: value };
        break;
      case "-T":
      case "--upload-file":
        problem = { code: "bodyFile", detail: value };
        break;
      case "-u":
      case "--user":
        headers.push(["Authorization", `Basic ${value}`]);
        break;
      case "-b":
      case "--cookie":
        headers.push(["Cookie", value]);
        break;
      case "-A":
      case "--user-agent":
        headers.push(["User-Agent", value]);
        break;
      case "-e":
      case "--referer":
        headers.push(["Referer", value]);
        break;
      case "-G":
      case "--get":
        query = true;
        break;
      case "-I":
      case "--head":
        method = "HEAD";
        break;
      case "--url":
        url = value;
        break;
    }
  }
  const has = (name) => headers.some(([k]) => k.toLowerCase() === name);
  if (query && data.length) url += `${url.includes("?") ? "&" : "?"}${data.splice(0).join("&")}`;
  if (data.length && !has("content-type")) headers.push(["Content-Type", json ? "application/json" : "application/x-www-form-urlencoded"]);
  if (json && !has("accept")) headers.push(["Accept", "application/json"]);
  const verb = method ?? (data.length ? "POST" : "GET");
  if (!isHttpMethod(verb)) problem ??= { code: "method", detail: verb };
  return { method: verb, url, headers, body: data.length ? [data.join("&")] : [], ...problem && { problem } };
}
function shellWords(text2) {
  const src = text2.replace(/[\\^]\r?\n/g, " ");
  const words = [];
  let word;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (/\s/.test(c)) {
      if (word !== void 0) words.push(word);
      word = void 0;
      if (c === "\n" && words.length > 1) break;
      continue;
    }
    word ??= "";
    if (c === "'" || c === "$" && src[i + 1] === "'") {
      const ansi = c === "$";
      if (ansi) i++;
      for (i++; i < src.length && src[i] !== "'"; i++) {
        if (ansi && src[i] === "\\") {
          const e = src[++i];
          if (e === "u") {
            word += String.fromCharCode(Number.parseInt(src.slice(i + 1, i + 5), 16));
            i += 4;
          } else word += { n: "\n", t: "	", r: "\r" }[e] ?? e;
        } else word += src[i];
      }
    } else if (c === '"') {
      for (i++; i < src.length && src[i] !== '"'; i++) {
        if (src[i] === "\\" && /["\\$`]/.test(src[i + 1] ?? "")) i++;
        word += src[i];
      }
    } else if (c === "\\") word += src[++i] ?? "";
    else word += c;
  }
  if (word !== void 0) words.push(word);
  return words;
}
var UNITS = { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 };
function offsetDate(now, amount, unit) {
  const n = Number(amount ?? 0);
  if (!n || !unit) return now;
  const out = new Date(now);
  if (unit === "y") out.setFullYear(out.getFullYear() + n);
  else if (unit === "M") out.setMonth(out.getMonth() + n);
  else return new Date(now.getTime() + n * (UNITS[unit] ?? 0));
  return out;
}
function formatDate(date2, format, local) {
  const kind = format.replace(/^["']|["']$/g, "");
  if (kind === "rfc1123") return date2.toUTCString();
  const pad = (n, width = 2) => String(n).padStart(width, "0");
  const zone = -date2.getTimezoneOffset();
  const offset = local ? `${zone < 0 ? "-" : "+"}${pad(Math.floor(Math.abs(zone) / 60))}:${pad(Math.abs(zone) % 60)}` : "Z";
  const get = (name) => local ? date2[`get${name}`]() : date2[`getUTC${name}`]();
  const pattern = kind === "iso8601" ? local ? "YYYY-MM-DDTHH:mm:ss.SSSZ" : "YYYY-MM-DDTHH:mm:ss.SSSZ" : kind;
  return pattern.replace(/\[([^\]]*)\]|YYYY|YY|MM|DD|HH|mm|ss|SSS|Z/g, (token, literal) => {
    if (literal !== void 0) return literal;
    switch (token) {
      case "YYYY":
        return pad(get("FullYear"), 4);
      case "YY":
        return pad(get("FullYear") % 100);
      case "MM":
        return pad(get("Month") + 1);
      case "DD":
        return pad(get("Date"));
      case "HH":
        return pad(get("Hours"));
      case "mm":
        return pad(get("Minutes"));
      case "ss":
        return pad(get("Seconds"));
      case "SSS":
        return pad(get("Milliseconds"), 3);
      default:
        return offset;
    }
  });
}
function jsonPath(body, path) {
  if (path === "*" || path === "$") return body;
  if (!path.startsWith("$")) return void 0;
  let at;
  try {
    at = JSON.parse(body);
  } catch {
    return void 0;
  }
  for (const m of path.slice(1).matchAll(/\.([\w$-]+)|\[(\d+)\]|\[['"]([^'"]+)['"]\]/g)) {
    const key = m[1] ?? m[2] ?? m[3];
    if (!at || typeof at !== "object") return void 0;
    at = at[key];
  }
  return at === void 0 ? void 0 : typeof at === "string" ? at : JSON.stringify(at);
}
function resolveVariables(text2, vars, ctx = {}) {
  const missing = [];
  const now = ctx.now ?? /* @__PURE__ */ new Date();
  const lookup = (raw, trail) => {
    const expr = raw.trim();
    if (expr.startsWith("%")) {
      const plain = lookup(expr.slice(1), trail);
      return plain === void 0 ? void 0 : encodeURIComponent(plain);
    }
    if (vars.has(expr) && !trail.includes(expr)) return fill(vars.get(expr), [...trail, expr]);
    if (expr.startsWith("$")) {
      const [head, ...args] = expr.match(/"[^"]*"|'[^']*'|\S+/g);
      switch (head) {
        case "$guid":
        case "$uuid":
        case "$random.uuid":
          return crypto.randomUUID();
        case "$timestamp":
          return String(Math.floor(offsetDate(now, args[0], args[1]).getTime() / 1e3));
        case "$isoTimestamp":
          return now.toISOString();
        case "$randomInt": {
          const [lo, hi] = [Number(args[0] ?? 0), Number(args[1] ?? 1e3)];
          return Number.isFinite(lo) && hi > lo ? String(lo + Math.floor(Math.random() * (hi - lo))) : void 0;
        }
        case "$datetime":
          return formatDate(offsetDate(now, args[1], args[2]), args[0] ?? "iso8601", false);
        case "$localDatetime":
          return formatDate(offsetDate(now, args[1], args[2]), args[0] ?? "iso8601", true);
        default:
          missing.push({ code: /^\$(?:processEnv|dotenv)$/.test(head) ? "envVariable" : "systemVariable", detail: expr });
          return void 0;
      }
    }
    const ref = /^([\w-]+)\.(request|response)\.(body|headers)\.(.+)$/.exec(expr);
    if (ref) {
      const from = ctx.responses?.get(ref[1])?.[ref[2]];
      if (!from) {
        missing.push({ code: "needsResponse", detail: ref[1] });
        return void 0;
      }
      const value = ref[3] === "body" ? jsonPath(from.body, ref[4]) : Object.entries(from.headers).find(([k]) => k.toLowerCase() === ref[4].toLowerCase())?.[1];
      if (value === void 0) missing.push({ code: "emptyResponseValue", detail: expr });
      return value;
    }
    missing.push({ code: "undefinedVariable", detail: expr });
    return void 0;
  };
  const fill = (value, trail) => value.replace(/\{\{([^{}\n]+)\}\}/g, (full, expr) => lookup(expr, trail) ?? full);
  return { text: fill(text2, []), missing };
}
var base64 = (text2) => btoa(String.fromCharCode(...new TextEncoder().encode(text2)));
function basicAuth(value) {
  const m = /^Basic\s+(.+)$/i.exec(value);
  if (!m) return value;
  const raw = m[1].trim();
  const pair = /\s/.test(raw) && !raw.includes(":") ? raw.replace(/\s+/, ":") : raw;
  return pair.includes(":") ? `Basic ${base64(pair)}` : value;
}
function absolute(url, headers) {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url) || url.startsWith("{{")) return url;
  if (url.startsWith("/")) {
    const host = Object.entries(headers).find(([k]) => k.toLowerCase() === "host")?.[1];
    return host ? `${/:(?:443|8443)$/.test(host) ? "https" : "http"}://${host}${url}` : url;
  }
  return `http://${url}`;
}
function parseHttpRequests(rawHttp, variables, ctx = {}) {
  const { requests, vars } = split(rawHttp);
  for (const [k, v] of Object.entries(variables ?? {})) vars.set(k, v);
  return requests.map((raw) => {
    const missing = [];
    const fill = (text2) => {
      const out = resolveVariables(text2, vars, ctx);
      missing.push(...out.missing);
      return out.text;
    };
    const headers = {};
    for (const [name2, value] of raw.headers) {
      const same = Object.keys(headers).find((k) => k.toLowerCase() === name2.toLowerCase());
      const text2 = fill(value);
      if (same) headers[same] += `${/^cookie$/i.test(name2) ? "; " : ", "}${text2}`;
      else headers[name2] = /^(?:proxy-)?authorization$/i.test(name2) ? basicAuth(text2) : text2;
    }
    const url = absolute(fill(raw.url), headers);
    const type = Object.entries(headers).find(([k]) => k.toLowerCase() === "content-type")?.[1] ?? "";
    let body;
    if (raw.body.length) {
      const text2 = resolveVariables(raw.body.join(/x-www-form-urlencoded/i.test(type) ? "" : "\n"), vars, ctx);
      missing.push(...text2.missing.filter((m) => m.code === "needsResponse" || m.code === "envVariable"));
      body = text2.text;
      if (raw.graphql) {
        const m = /^([\s\S]*?)(?:\r?\n\s*\r?\n(\{[\s\S]*))?$/.exec(body);
        let extra;
        try {
          extra = m[2] ? JSON.parse(m[2]) : void 0;
        } catch {
          extra = void 0;
        }
        body = JSON.stringify({ query: (extra === void 0 ? body : m[1]).trim(), ...extra !== void 0 && { variables: extra } });
        if (!type) headers["Content-Type"] = "application/json";
      }
    }
    const problem = raw.problem ?? missing[0];
    const name = raw.name ?? raw.title;
    return {
      ...name && { name },
      method: isHttpMethod(raw.method) ? raw.method : "GET",
      url,
      headers,
      ...body !== void 0 && { body },
      line: raw.line,
      ...raw.noRedirect && { noRedirect: true },
      ...problem && { problem }
    };
  });
}

// web/drift-text.ts
var KINDS = {
  MISSING_BACKEND_ROUTE: ["\u540E\u7AEF\u6CA1\u6709\u8FD9\u4E2A\u63A5\u53E3", "Missing backend route"],
  UNDOCUMENTED_ROUTE: ["\u6CA1\u5199\u8FDB\u63A5\u53E3\u6587\u6863", "Undocumented route"],
  METHOD_MISMATCH: ["\u8BF7\u6C42\u65B9\u6CD5\u4E0D\u4E00\u81F4", "Method mismatch"],
  FIELD_CASING_DRIFT: ["\u5B57\u6BB5\u5199\u6CD5\u4E0D\u4E00\u81F4", "Field casing"],
  MISSING_REQUIRED_PARAM: ["\u6F0F\u4F20\u5FC5\u586B\u53C2\u6570", "Missing required param"],
  RESPONSE_FIELD_DRIFT: ["\u54CD\u5E94\u91CC\u6CA1\u6709\u8FD9\u4E2A\u5B57\u6BB5", "Unknown response field"],
  UNHANDLED_ERROR_STATUS: ["\u9519\u8BEF\u72B6\u6001\u6CA1\u5904\u7406", "Unhandled error status"]
};
var SEVERITIES = { error: ["\u9519\u8BEF", "Error"], warning: ["\u8B66\u544A", "Warning"], info: ["\u63D0\u793A", "Info"] };
var FRAMEWORKS = {
  express: "Express",
  fastify: "Fastify",
  koa: "Koa",
  hono: "Hono",
  nextjs: "Next.js",
  nestjs: "NestJS",
  nitro: "Nitro",
  sveltekit: "SvelteKit",
  fastapi: "FastAPI",
  flask: "Flask",
  gin: "Gin",
  echo: "Echo",
  fiber: "Fiber",
  chi: "Chi",
  nethttp: "net/http",
  spring: "Spring"
};
var CLIENTS = { fetch: "fetch", axios: "axios", http: "HTTP client", swr: "SWR", eventsource: "EventSource", jquery: "jQuery" };
var kindLabel = (kind, locale) => KINDS[kind][locale === "zh" ? 0 : 1];
var severityLabel = (severity, locale) => SEVERITIES[severity][locale === "zh" ? 0 : 1];
var frameworkLabel = (framework) => FRAMEWORKS[framework] ?? framework;
var clientLabel = (client, locale) => client === "http" && locale === "zh" ? "HTTP \u5BA2\u6237\u7AEF" : CLIENTS[client] ?? client;
var ZH = {
  method: (d) => [`${d.at} \u8C03\u7528\u7684\u662F ${d.called}\uFF0C\u540E\u7AEF\u6216\u63A5\u53E3\u6587\u6863\u91CC\u5B9A\u4E49\u7684\u662F ${d.defined}\u3002`, `\u628A ${d.at} \u7684\u8BF7\u6C42\u65B9\u6CD5\u6539\u6210\u548C ${d.defined} \u4E00\u81F4\u3002`],
  missingCaller: (d, f) => [`${d.at} \u8C03\u7528\u4E86 ${f.method} ${f.path}\uFF0C\u540E\u7AEF\u6CA1\u6709\u5BF9\u5E94\u7684\u63A5\u53E3\u3002`, "\u5728\u540E\u7AEF\u8865\u4E0A\u8FD9\u4E2A\u63A5\u53E3\uFF0C\u6216\u5220\u6389\u8FD9\u5904\u8FC7\u671F\u7684\u8C03\u7528\u3002"],
  missingCallerBase: (d, f) => [`${d.at} \u8C03\u7528\u4E86 ${f.method} ${f.path}\uFF0C\u540E\u7AEF\u6CA1\u6709\u5BF9\u5E94\u7684\u63A5\u53E3\u3002\u5730\u5740\u5F00\u5934\u662F\u53D8\u91CF\uFF0C\u4E5F\u53EF\u80FD\u662F\u522B\u7684\u670D\u52A1\u3002`, "\u786E\u8BA4\u8FD9\u4E2A\u5730\u5740\u6307\u5411\u54EA\u4E2A\u670D\u52A1\uFF1B\u5982\u679C\u5C31\u662F\u672C\u9879\u76EE\uFF0C\u8865\u4E0A\u63A5\u53E3\u6216\u6539\u6B63\u5730\u5740\u3002"],
  undocumentedCaller: (d, f) => [`${d.at} \u8C03\u7528\u4E86 ${f.method} ${f.path}\uFF0C\u63A5\u53E3\u6587\u6863\u201C${d.spec}\u201D\u91CC\u6CA1\u6709\u3002`, "\u628A\u5B83\u8865\u8FDB\u63A5\u53E3\u6587\u6863\uFF0C\u6216\u6539\u6B63\u8FD9\u5904\u7684\u5730\u5740\u3002"],
  missingSpec: (_d, f) => [`\u63A5\u53E3\u6587\u6863\u91CC\u6709 ${f.method} ${f.path}\uFF0C\u540E\u7AEF\u6CA1\u6709\u5B9E\u73B0\u3002`, "\u5728\u540E\u7AEF\u5B9E\u73B0\u5B83\uFF0C\u6216\u4ECE\u63A5\u53E3\u6587\u6863\u91CC\u5220\u6389\u3002"],
  undocumented: (d, f) => [`\u540E\u7AEF\u6709 ${f.method} ${f.path}\uFF0C\u63A5\u53E3\u6587\u6863\u201C${d.spec}\u201D\u91CC\u6CA1\u6709\u3002`, "\u5728\u63A5\u53E3\u6587\u6863\u7684 paths \u91CC\u8865\u4E0A\u5B83\u3002"],
  casingSpecRequest: (d) => [`\u8BF7\u6C42\u5B57\u6BB5\u540E\u7AEF\u5199\u4F5C ${d.backend}\uFF0C\u63A5\u53E3\u6587\u6863\u5199\u4F5C ${d.spec}\u3002`, `\u4E24\u8FB9\u7EDF\u4E00\u6210 ${d.spec}\u3002`],
  casingSpecResponse: (d) => [`\u54CD\u5E94\u5B57\u6BB5\u540E\u7AEF\u5199\u4F5C ${d.backend}\uFF0C\u63A5\u53E3\u6587\u6863\u5199\u4F5C ${d.spec}\u3002`, `\u4E24\u8FB9\u7EDF\u4E00\u6210 ${d.spec}\u3002`],
  casingRequest: (d) => [`${d.at} \u53D1\u9001\u7684\u5B57\u6BB5\u662F ${d.sent}\uFF0C\u63A5\u53E3\u8981\u7684\u662F ${d.expected}\u3002`, `\u628A ${d.sent} \u6539\u6210 ${d.expected}\uFF0C\u6216\u5728\u53D1\u9001\u524D\u505A\u4E00\u6B21\u5B57\u6BB5\u8F6C\u6362\u3002`],
  casingResponse: (d) => [`\u63A5\u53E3\u8FD4\u56DE\u7684\u5B57\u6BB5\u662F ${d.returned}\uFF0C${d.at} \u8BFB\u7684\u662F ${d.read}\u3002`, `\u6539\u6210\u8BFB\u53D6 ${d.returned}\u3002`],
  missingQuery: (d) => [`${d.at} \u6CA1\u6709\u4F20\u5FC5\u586B\u7684\u67E5\u8BE2\u53C2\u6570 ${d.field}\u3002`, `\u5728\u8FD9\u5904\u7684\u67E5\u8BE2\u53C2\u6570\u91CC\u52A0\u4E0A ${d.field}\u3002`],
  missingField: (d) => [`${d.at} \u7684\u8BF7\u6C42\u4F53\u91CC\u6CA1\u6709\u5FC5\u586B\u5B57\u6BB5 ${d.field}\u3002`, `\u5728\u8FD9\u5904\u7684\u8BF7\u6C42\u4F53\u91CC\u52A0\u4E0A ${d.field}\u3002`],
  responseField: (d) => [`${d.at} \u8BFB\u53D6\u4E86\u54CD\u5E94\u5B57\u6BB5 ${d.field}\uFF0C\u540E\u7AEF\u548C\u63A5\u53E3\u6587\u6863\u91CC\u90FD\u6CA1\u6709\u3002`, `\u786E\u8BA4\u662F\u54CD\u5E94\u91CC\u6F0F\u4E86 ${d.field}\uFF0C\u8FD8\u662F\u8FD9\u5904\u8BFB\u9519\u4E86\u3002`],
  unhandled: (d) => [`\u8FD9\u4E2A\u63A5\u53E3\u4F1A\u8FD4\u56DE ${d.status}\uFF0C${d.at} \u6CA1\u6709\u5904\u7406\u3002`, "\u5728\u8FD9\u5904\u68C0\u67E5\u54CD\u5E94\u72B6\u6001\uFF0C\u4F8B\u5982 if (!res.ok)\u3002"]
};
function findingText(f, locale) {
  const zh = locale === "zh" && f.detail ? ZH[f.detail.variant] : void 0;
  return zh ? zh(f.detail, f) : [f.message, f.suggestion];
}
var ZH_NOTES = [
  [/^(\d+) \$ref\(s\) point to a web address/, (m) => `\u89C4\u8303\u91CC\u6709 ${m[1]} \u5904\u5F15\u7528\u6307\u5411\u7F51\u5740\uFF0C\u6CA1\u6709\u8054\u7F51\u4E0B\u8F7D\u3002`],
  [/^(\d+) referenced file\(s\) could not be read: (.*?)\.?$/, (m) => `\u89C4\u8303\u5F15\u7528\u7684 ${m[1]} \u4E2A\u6587\u4EF6\u8BFB\u4E0D\u5230\uFF1A${m[2]}`],
  [/^(\d+) file\(s\) have syntax errors and were skipped: (.*?)\.?$/, (m) => `${m[1]} \u4E2A\u6587\u4EF6\u6709\u8BED\u6CD5\u9519\u8BEF\uFF0C\u5DF2\u8DF3\u8FC7\uFF1A${m[2]}`],
  [/^(\d+) request\(s\) build their whole address/, (m) => `${m[1]} \u5904\u8BF7\u6C42\u7684\u5730\u5740\u5728\u8FD0\u884C\u65F6\u624D\u62FC\u51FA\u6765\uFF0C\u6CA1\u6CD5\u6BD4\u5BF9\u3002`],
  [/^Skipped (\d+) oversized/, (m) => `\u8DF3\u8FC7\u4E86 ${m[1]} \u4E2A\u592A\u5927\u6216\u8BFB\u4E0D\u51FA\u6765\u7684\u6587\u4EF6\u3002`],
  [/^Stopped after (\d+) files; (\d+) more/, (m) => `\u8BFB\u5230 ${m[1]} \u4E2A\u6587\u4EF6\u540E\u505C\u4E0B\uFF0C\u8FD8\u6709 ${m[2]} \u4E2A\u6CA1\u8BFB\u3002\u628A\u5DE5\u4F5C\u533A\u8DEF\u5F84\u6307\u5230\u5B50\u76EE\u5F55\u53EF\u4EE5\u67E5\u5B8C\u3002`]
];
function noteText(note, locale) {
  if (locale === "en") return note.text;
  const d = note.detail;
  switch (note.code) {
    case "external":
      return `${d.count} \u5904\u8C03\u7528\u53D1\u5F80\u522B\u7684\u670D\u52A1\uFF08${d.hosts}\uFF09\uFF0C\u4E0D\u53C2\u4E0E\u6BD4\u5BF9\u3002`;
    case "specNoOverlap":
      return `\u63A5\u53E3\u6587\u6863\u91CC\u7684 ${d.count} \u4E2A\u63A5\u53E3\u548C\u8FD9\u91CC\u7684\u540E\u7AEF\u8DEF\u7531\u4E00\u4E2A\u90FD\u5BF9\u4E0D\u4E0A\uFF0C\u6240\u4EE5\u53EA\u5217\u51FA\u6765\u3001\u4E0D\u4E92\u76F8\u6BD4\u5BF9\u3002\u53EF\u80FD\u662F\u53E6\u4E00\u4E2A\u670D\u52A1\u7684\u6587\u6863\uFF0C\u6216\u8005\u8DEF\u7531\u5728\u6784\u5EFA\u65F6\u624D\u751F\u6210\u3002`;
    case "specChosen":
      return `\u627E\u5230 ${d.count} \u4EFD OpenAPI \u6587\u4EF6\uFF0C\u7528\u7684\u662F\u5BF9\u5F97\u4E0A\u6700\u591A\u7684 ${d.file}\u3002`;
    case "specPrefix":
    case "callPrefix": {
      const who = note.code === "specPrefix" ? "\u63A5\u53E3\u6587\u6863\u91CC\u7684\u8DEF\u5F84" : "\u524D\u7AEF\u8C03\u7528\u7684\u8DEF\u5F84";
      return d.mode === "add" ? `${who}\u524D\u9762\u8865\u4E0A ${d.prefix} \u540E\u518D\u6BD4\u5BF9\uFF0C\u8FD9\u6837\u80FD\u5BF9\u4E0A ${d.count} \u4E2A\u8DEF\u5F84\u3002` : `${who}\u53BB\u6389\u5F00\u5934\u7684 ${d.prefix} \u540E\u518D\u6BD4\u5BF9\uFF0C\u8FD9\u6837\u80FD\u5BF9\u4E0A ${d.count} \u4E2A\u8DEF\u5F84\u3002`;
    }
    default:
      for (const [re, say] of ZH_NOTES) {
        const m = re.exec(note.text);
        if (m) return say(m);
      }
      return note.text;
  }
}

// web/page.ts
var OWN_ACCOUNT_TEXT = {
  zh: {
    "feature.mock": "\u7528\u4F60\u81EA\u5DF1\u7684 OpenAPI \u542F\u52A8 127.0.0.1 \u672C\u5730 Mock \u670D\u52A1\uFF0C\u53EF\u6307\u5B9A\u8FD4\u56DE\u7684\u72B6\u6001\u7801",
    "featureName.mock": "\u672C\u5730 Mock \u670D\u52A1",
    "lockedReason.mock": "\u514D\u8D39\uFF1A\u626B\u63CF\u63A5\u53E3\u3001\u67E5\u6F02\u79FB\u3001\u53D1\u8BF7\u6C42\u3002\u7528\u81EA\u5DF1\u7684\u63A5\u53E3\u542F\u52A8 Mock \u670D\u52A1\u9700\u8981 Pro\u3002",
    "feature.replay": "\u628A\u8BF7\u6C42\u5386\u53F2\u91CC\u5F55\u5230\u7684\u771F\u5B9E\u54CD\u5E94\u76F4\u63A5\u5F53 Mock \u63D0\u4F9B",
    "featureName.replay": "\u7528\u5F55\u5230\u7684\u54CD\u5E94\u505A Mock",
    "lockedReason.replay": "\u514D\u8D39\uFF1A\u626B\u63CF\u63A5\u53E3\u3001\u67E5\u6F02\u79FB\u3001\u53D1\u8BF7\u6C42\u3002\u7528\u5F55\u5230\u7684\u54CD\u5E94\u542F\u52A8 Mock \u670D\u52A1\u9700\u8981 Pro\u3002",
    "perk.mock": "\u7528\u81EA\u5DF1\u7684 OpenAPI \u542F\u52A8 127.0.0.1 \u672C\u5730 Mock",
    "perk.replay": "\u628A\u5F55\u5230\u7684\u771F\u5B9E\u54CD\u5E94\u5F53 Mock",
    "perk.platforms": "\u4E00\u6B21\u4E70\u65AD\u6C38\u4E45\u6709\u6548\uFF0C\u5404\u7F16\u8F91\u5668\u4E0E\u667A\u80FD\u4F53\u5BBF\u4E3B\u901A\u7528\uFF08\u4E0E\u5176\u4ED6\u4EA7\u54C1\u4F1A\u5458\u72EC\u7ACB\uFF09"
  },
  en: {
    "feature.mock": "Serve a 127.0.0.1 mock of your own OpenAPI file, with status overrides",
    "featureName.mock": "Local mock server",
    "lockedReason.mock": "Free: endpoint scans, drift checks and requests. Running a mock server for your own API needs Pro.",
    "feature.replay": "Serve the real responses recorded in your request history",
    "featureName.replay": "Mock from recorded responses",
    "lockedReason.replay": "Free: endpoint scans, drift checks and requests. Serving recorded responses from a mock server needs Pro.",
    "perk.mock": "A 127.0.0.1 mock server from your own OpenAPI file",
    "perk.replay": "Recorded responses served as a mock",
    "perk.platforms": "One-time purchase \xB7 Lifetime access across every editor and agent (independent from other products)"
  }
};
var FEATURES = ["mock", "replay"];
var PERKS = ["perk.mock", "perk.replay", "perk.platforms"];
var TEXT2 = {
  zh: {
    title: "PactPulse \u2014 \u672C\u5730\u63A5\u53E3\u8C03\u8BD5\u4E0E\u5951\u7EA6\u9632\u6F02\u79FB\u5DE5\u4F5C\u53F0",
    repoLabel: "\u5DE5\u4F5C\u533A\u8DEF\u5F84",
    repoPlaceholder: "\u9879\u76EE\u6587\u4EF6\u5939\u7684\u5B8C\u6574\u8DEF\u5F84",
    specLabel: "OpenAPI \u6587\u4EF6\uFF08\u53EF\u9009\uFF0C\u7559\u7A7A\u81EA\u52A8\u627E\uFF09",
    specPlaceholder: "openapi.yaml / openapi.json",
    checkDriftBtn: "\u68C0\u67E5\u4E09\u7AEF\u5951\u7EA6",
    tryExampleBtn: "\u4E00\u952E\u8BD5\u73A9\u793A\u4F8B",
    idleBanner: "\u586B\u597D\u5DE5\u4F5C\u533A\u8DEF\u5F84\u540E\u70B9\u300C\u68C0\u67E5\u4E09\u7AEF\u5951\u7EA6\u300D\uFF0C\u770B\u540E\u7AEF\u8DEF\u7531\u3001\u63A5\u53E3\u6587\u6863\u548C\u524D\u7AEF\u8C03\u7528\u54EA\u91CC\u5BF9\u4E0D\u4E0A\uFF1B\u4E5F\u53EF\u4EE5\u5148\u70B9\u300C\u4E00\u952E\u8BD5\u73A9\u793A\u4F8B\u300D\u3002",
    scanningBanner: "\u6B63\u5728\u8BFB\u53D6\u540E\u7AEF\u8DEF\u7531\u3001\u63A5\u53E3\u6587\u6863\u548C\u524D\u7AEF\u8C03\u7528\u2026",
    driftSummary: "\u5BF9\u9F50\u63A5\u53E3 {aligned}/{total} \xB7 \u9519\u8BEF {errors} \xB7 \u8B66\u544A {warnings}",
    syncScore: "\u540C\u6B65\u5206 {score}/100",
    noScore: "\u65E0\u540C\u6B65\u5206",
    nothingToCompare: "\u6CA1\u6709\u53EF\u6BD4\u5BF9\u7684\u5185\u5BB9\uFF1A\u5728 {files} \u4E2A\u6587\u4EF6\u91CC\u626B\u5230 {backend} \u4E2A\u540E\u7AEF\u8DEF\u7531\u3001{openapi} \u4E2A OpenAPI \u63A5\u53E3\u3001{frontend} \u5904\u524D\u7AEF\u8C03\u7528\u3002\u4E09\u8005\u81F3\u5C11\u8981\u6709\u4E24\u7C7B\u624D\u80FD\u6BD4\u5BF9\uFF0C\u8BF7\u68C0\u67E5\u4ED3\u5E93\u8DEF\u5F84\u6216\u6307\u5B9A OpenAPI \u6587\u4EF6\u3002",
    resultHeading: "\u68C0\u67E5\u7ED3\u679C",
    checked: "\u68C0\u67E5\u5B8C\u6210\uFF0C\u8BFB\u4E86 {files} \u4E2A\u6587\u4EF6\uFF0C\u7ED3\u679C\u5728\u4E0B\u65B9\u3002",
    matrixHeading: "\u4E09\u7AEF\u5951\u7EA6\u5BF9\u9F50\u77E9\u9635",
    copyBriefBtn: "\u590D\u5236\u7ED9\u667A\u80FD\u4F53\u7684\u7B80\u62A5",
    colMethod: "\u65B9\u6CD5 / \u8DEF\u5F84",
    colBackend: "\u540E\u7AEF\u8DEF\u7531",
    colOpenApi: "\u63A5\u53E3\u6587\u6863",
    colFrontend: "\u524D\u7AEF\u8C03\u7528",
    colStatus: "\u5BF9\u9F50\u72B6\u6001",
    findingsHeading: "\u95EE\u9898\u548C\u6539\u6CD5",
    noFindings: "\u6CA1\u6709\u53D1\u73B0\u5BF9\u4E0D\u4E0A\u7684\u5730\u65B9\uFF0C\u4E09\u7AEF\u4E00\u81F4\u3002",
    briefSummary: "\u67E5\u770B\u7ED9\u667A\u80FD\u4F53\u7684\u7B80\u62A5",
    runnerHeading: "\u63A5\u53E3\u8C03\u8BD5\u53F0",
    httpLabel: "\u8BF7\u6C42\u5185\u5BB9",
    demoCheckout: "\u4E0B\u5355\uFF08\u8BF7\u6C42\u5934\u91CC\u7684\u5BC6\u94A5\u4F1A\u906E\u4F4F\uFF09",
    demoStream: "\u8BA2\u9605\u8BA2\u5355\u4E8B\u4EF6\u6D41\uFF08SSE\uFF09",
    httpPlaceholder: "\u5199\u4E00\u4E2A\u8BF7\u6C42\uFF0C\u4F8B\u5982\uFF1A\nGET http://127.0.0.1:3000/health\n\n\u652F\u6301 .http \u8BED\u6CD5\uFF08### \u5206\u9694\u3001@\u53D8\u91CF\u3001{{$guid}}\uFF09\uFF0C\u4E5F\u53EF\u4EE5\u76F4\u63A5\u7C98\u8D34 cURL",
    sendRequestBtn: "\u53D1\u9001\u8BF7\u6C42",
    secretMaskHint: "{key} \u4E5F\u80FD\u53D1\u9001 \xB7 \u8BF7\u6C42\u5934\u91CC\u7684\u5BC6\u94A5\u53EA\u663E\u793A ****",
    maskedHeadersLabel: "\u53D1\u51FA\u7684\u8BF7\u6C42\u5934\uFF08\u5BC6\u94A5\u5DF2\u906E\uFF09",
    responseBodyLabel: "\u54CD\u5E94\u6B63\u6587",
    sseTimelineLabel: "SSE \u4E8B\u4EF6\u65F6\u95F4\u8F74",
    mockHeading: "\u672C\u673A Mock \u670D\u52A1",
    mockStopped: "\u672A\u542F\u52A8",
    mockRunning: "\u8FD0\u884C\u4E2D ({n} \u8DEF\u7531)",
    mockToggleStart: "\u542F\u52A8\u672C\u5730 Mock",
    mockToggleStop: "\u505C\u6B62\u672C\u5730 Mock",
    mockPreviewLabel: "\u54CD\u5E94\u9884\u89C8",
    mockPreviewBtn: "\u9884\u89C8",
    mockSendBtn: "\u586B\u5165\u8C03\u8BD5\u53F0",
    statusSynced: "\u5DF2\u5BF9\u9F50",
    statusDrifted: "\u6709\u51FA\u5165",
    statusMissingBackend: "\u540E\u7AEF\u6CA1\u6709",
    statusUndocumented: "\u6587\u6863\u6CA1\u6709",
    statusMethodMismatch: "\u65B9\u6CD5\u4E0D\u4E00\u81F4",
    missing: "\u6CA1\u6709",
    briefCopied: "\u5DF2\u590D\u5236\uFF0C\u7C98\u8D34\u7ED9\u667A\u80FD\u4F53\u5373\u53EF",
    requestFailed: "\u8BF7\u6C42\u5931\u8D25\uFF1A{error}",
    emptyHttp: "\u5148\u5728\u4E0A\u9762\u5199\u4E00\u4E2A\u8BF7\u6C42\uFF0C\u4F8B\u5982 GET http://127.0.0.1:3000/health\uFF0C\u6216\u70B9\u300C\u4E00\u952E\u8BD5\u73A9\u793A\u4F8B\u300D\u586B\u5165\u4E00\u4EFD\u3002",
    needPro: "\u6CA1\u6709\u542F\u52A8\uFF1A\u7528\u81EA\u5DF1\u7684\u63A5\u53E3\u542F\u52A8 Mock \u670D\u52A1\u9700\u8981 Pro\u3002\u54CD\u5E94\u9884\u89C8\u3001\u68C0\u67E5\u548C\u53D1\u8BF7\u6C42\u4ECD\u7136\u514D\u8D39\u3002",
    mockProHint: "\u542F\u52A8\u81EA\u5DF1\u63A5\u53E3\u7684 Mock \u670D\u52A1\u9700\u8981 Pro\uFF1B\u70B9\u300C\u9884\u89C8\u300D\u770B\u54CD\u5E94\u3001\u542F\u52A8\u5185\u7F6E\u793A\u4F8B\u7684 Mock \u90FD\u514D\u8D39\u3002",
    demoHint: "\u8FD9\u662F\u5185\u7F6E\u793A\u4F8B\u7684\u7ED3\u679C\uFF0C\u793A\u4F8B\u7684 Mock \u4E5F\u80FD\u76F4\u63A5\u542F\u52A8\u3002\u68C0\u67E5\u4F60\u81EA\u5DF1\u7684\u5DE5\u7A0B\u540C\u6837\u514D\u8D39\u3001\u4E0D\u9650\u6B21\uFF1B\u542F\u52A8\u81EA\u5DF1\u63A5\u53E3\u7684 Mock \u670D\u52A1\u9700\u8981 Pro\u3002",
    demoLoaded: "\u8FD9\u662F\u5185\u7F6E\u7684\u7535\u5546\u4E0B\u5355\u793A\u4F8B\uFF1A\u91CC\u9762\u6709\u5B57\u6BB5\u5927\u5C0F\u5199\u4E0D\u4E00\u81F4\u3001\u6F0F\u4F20\u5FC5\u586B\u53C2\u6570\u3001409 \u6CA1\u5904\u7406\u7B49\u95EE\u9898\u3002",
    needRepo: "\u5148\u586B\u5DE5\u4F5C\u533A\u8DEF\u5F84\uFF0C\u6216\u70B9\u300C\u4E00\u952E\u8BD5\u73A9\u793A\u4F8B\u300D\u3002",
    uploadSpecBtn: "\u4E0A\u4F20 OpenAPI \u6587\u4EF6",
    removeFileBtn: "\u79FB\u9664\u6587\u4EF6",
    dropHint: "\u4E5F\u53EF\u4EE5\u628A .json / .yaml \u6587\u4EF6\u62D6\u5230\u8FD9\u91CC",
    specLoaded: "\u5DF2\u8BFB\u5165 {name}\uFF1A{n} \u4E2A\u63A5\u53E3\u3002\u73B0\u5728\u53EF\u4EE5\u542F\u52A8 Mock\uFF1B\u586B\u597D\u5DE5\u4F5C\u533A\u8DEF\u5F84\u540E\u53EF\u4EE5\u68C0\u67E5\u4E09\u7AEF\u5951\u7EA6\u3002",
    fileTooLarge: "{name} \u592A\u5927\uFF08\u4E0A\u9650 900 KB\uFF09\u3002",
    openHttpBtn: "\u8F7D\u5165 .http \u6587\u4EF6",
    historyBtn: "\u8BF7\u6C42\u5386\u53F2",
    historyHint: "\u53EA\u5B58\u5728\u672C\u673A\uFF08\u6700\u8FD1 100 \u6761\uFF09\uFF0C\u5BC6\u94A5\u5DF2\u906E\u6389",
    historyClearBtn: "\u6E05\u7A7A\u5386\u53F2",
    historyEmpty: "\u8FD8\u6CA1\u6709\u53D1\u8FC7\u8BF7\u6C42\u3002",
    reuseBtn: "\u586B\u56DE\u8C03\u8BD5\u53F0",
    reuseDone: "\u5DF2\u586B\u56DE\u8C03\u8BD5\u53F0",
    reuseHint: "\u5DF2\u586B\u56DE\u3002\u5386\u53F2\u91CC\u7684\u5BC6\u94A5\u662F ****\uFF0C\u53D1\u9001\u524D\u8981\u91CD\u65B0\u586B\u4E0A\u3002",
    copyResponseBtn: "\u590D\u5236\u54CD\u5E94",
    recordMockBtn: "\u8BBE\u4E3A Mock",
    copied: "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F",
    copyFailed: "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u4E2D\u590D\u5236",
    notSaved: "\u8FD9\u6761\u54CD\u5E94\u6CA1\u80FD\u5B58\u8FDB\u5386\u53F2\uFF0C\u65E0\u6CD5\u8BBE\u4E3A Mock\u3002",
    recordedTag: "\u5F55\u5236",
    mockFromUpload: "\u542F\u52A8\u65F6\u4F7F\u7528\uFF1A\u4E0A\u4F20\u7684\u6587\u4EF6 {name}",
    mockFromPath: "\u542F\u52A8\u65F6\u4F7F\u7528\uFF1A{path}",
    mockFromRepo: "\u542F\u52A8\u65F6\u4F7F\u7528\uFF1A\u4E0A\u65B9\u5DE5\u4F5C\u533A\u8DEF\u5F84\u91CC\u627E\u5230\u7684 OpenAPI \u6587\u4EF6",
    mockFromDemo: "\u542F\u52A8\u65F6\u4F7F\u7528\uFF1A\u5185\u7F6E\u793A\u4F8B\u89C4\u8303",
    mockServing: "\u5F53\u524D\u8DEF\u7531\u6765\u81EA\uFF1A{source}",
    sourceExample: "\u5185\u7F6E\u793A\u4F8B",
    sourceRecorded: "\u5F55\u5230\u7684\u54CD\u5E94",
    err_repoMissing: "\u5DE5\u4F5C\u533A\u8DEF\u5F84\u4E0D\u5B58\u5728\uFF1A{detail}",
    err_repoNotDir: "\u8FD9\u4E2A\u8DEF\u5F84\u662F\u6587\u4EF6\uFF0C\u4E0D\u662F\u6587\u4EF6\u5939\uFF1A{detail}",
    err_specMissing: "\u627E\u4E0D\u5230 OpenAPI \u6587\u4EF6\uFF1A{detail}",
    err_noSpec: "\u6CA1\u6709\u627E\u5230 OpenAPI \u6587\u4EF6\u3002\u8BF7\u586B\u5199 OpenAPI \u8DEF\u5F84\u6216\u4E0A\u4F20\u6587\u4EF6\uFF0C\u4E5F\u53EF\u4EE5\u70B9\u300C\u4E00\u952E\u8BD5\u73A9\u793A\u4F8B\u300D\u3002",
    err_badSpec: "\u8BFB\u4E0D\u61C2\u8FD9\u4E2A OpenAPI \u6587\u4EF6\uFF1A{detail}\u3002\u9700\u8981 OpenAPI 3.x \u6216 Swagger 2.0 \u7684 JSON\u3001YAML \u6587\u4EF6\u3002",
    err_emptySpec: "{detail} \u91CC\u6CA1\u6709\u4EFB\u4F55\u63A5\u53E3\uFF08\u7F3A\u5C11 paths\uFF09\u3002\u9700\u8981 OpenAPI 3.x \u6216 Swagger 2.0 \u7684 JSON\u3001YAML \u6587\u4EF6\u3002",
    err_badRequestText: "\u6CA1\u6CD5\u4ECE\u8FD9\u6BB5\u6587\u5B57\u91CC\u8BFB\u51FA\u8BF7\u6C42\u3002\u7B2C\u4E00\u884C\u8981\u50CF GET http://127.0.0.1:3000/health \u8FD9\u6837\u3002",
    err_badUrl: "\u8BF7\u6C42\u5730\u5740\u683C\u5F0F\u4E0D\u5BF9\uFF1A{detail}",
    err_protocol: "\u53EA\u652F\u6301 http:// \u548C https:// \u5730\u5740\u3002",
    err_unreachable: "\u8FDE\u4E0D\u4E0A {detail}",
    whyJoin: "\uFF1A",
    whyRefused: "\u8FD9\u4E2A\u7AEF\u53E3\u4E0A\u6CA1\u6709\u670D\u52A1\u5728\u8FD0\u884C\uFF08ECONNREFUSED\uFF09",
    whyNoHost: "\u627E\u4E0D\u5230\u8FD9\u4E2A\u4E3B\u673A\u540D\uFF08ENOTFOUND\uFF09",
    whyReset: "\u8FDE\u63A5\u88AB\u5BF9\u65B9\u65AD\u5F00\uFF08ECONNRESET\uFF09",
    whyBadPort: "\u8FD9\u4E2A\u7AEF\u53E3\u88AB fetch \u6807\u51C6\u7981\u7528\uFF0C\u8BF7\u7ED9\u670D\u52A1\u6362\u4E00\u4E2A\u7AEF\u53E3",
    whyTimeout: "\u7B49\u4E86 10 \u79D2\u6CA1\u6709\u56DE\u5E94",
    err_noRecord: "\u8FD8\u6CA1\u6709\u5F55\u5230\u54CD\u5E94\uFF0C\u5148\u53D1\u9001\u4E00\u4E2A\u8BF7\u6C42\u3002",
    filterAll: "\u5168\u90E8 {n}",
    filterIssues: "\u6709\u95EE\u9898 {n}",
    filterPlaceholder: "\u6309\u8DEF\u5F84\u6216\u6587\u4EF6\u7B5B\u9009",
    filterLabel: "\u7B5B\u9009\u63A5\u53E3",
    noMatch: "\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u7684\u63A5\u53E3\u3002",
    showMore: "\u518D\u663E\u793A {n} \u6761",
    specUsed: "\u63A5\u53E3\u6587\u6863\uFF1A{file}",
    specNone: "\u6CA1\u6709\u627E\u5230\u63A5\u53E3\u6587\u6863\uFF0C\u53EA\u6BD4\u5BF9\u4E86\u540E\u7AEF\u548C\u524D\u7AEF\u3002",
    requestPicker: "\u9009\u62E9\u8981\u53D1\u9001\u7684\u8BF7\u6C42",
    sending: "\u53D1\u9001\u4E2D\u2026",
    checking: "\u68C0\u67E5\u4E2D\u2026",
    starting: "\u542F\u52A8\u4E2D\u2026",
    responseHeadersLabel: "\u54CD\u5E94\u5934",
    stoppedTimeout: "\u5230 10 \u79D2\u8FD8\u6CA1\u7ED3\u675F\uFF0C\u5148\u663E\u793A\u5DF2\u7ECF\u6536\u5230\u7684 {n}\u3002",
    stoppedSize: "\u54CD\u5E94\u8D85\u8FC7 8 MB\uFF0C\u53EA\u663E\u793A\u5F00\u5934\u3002",
    nEvents: "{n} \u4E2A\u4E8B\u4EF6",
    nBytes: "{n} \u5B57\u8282",
    binaryBody: "\u4E0D\u662F\u6587\u672C\uFF08{type}\uFF0C{size}\uFF09\uFF0C\u4E0D\u663E\u793A\u5185\u5BB9\u3002",
    emptyBody: "\uFF08\u6CA1\u6709\u54CD\u5E94\u6B63\u6587\uFF09",
    copyUrlBtn: "\u590D\u5236\u5730\u5740",
    mockHint: "\u672C\u673A\u7F51\u9875\u53EF\u4EE5\u76F4\u63A5\u8C03\u7528\u3002\u8981\u770B\u522B\u7684\u72B6\u6001\uFF0C\u5728\u5730\u5740\u540E\u52A0 `?_mockStatus=409`\u3002",
    err_bodyFile: "\u8BF7\u6C42\u4F53\u5F15\u7528\u4E86\u6587\u4EF6 {detail}\u3002\u8BF7\u628A\u6587\u4EF6\u5185\u5BB9\u76F4\u63A5\u8D34\u8FDB\u6765\uFF0C\u8FD9\u91CC\u4E0D\u8BFB\u53D6\u8BF7\u6C42\u91CC\u5199\u7684\u6587\u4EF6\u3002",
    err_form: "\u4E0D\u652F\u6301\u4E0A\u4F20\u6587\u4EF6\u7684\u8868\u5355\uFF08curl -F\uFF09\u3002\u8BF7\u6539\u7528 JSON \u6216 url \u7F16\u7801\u7684\u8BF7\u6C42\u4F53\u3002",
    err_method: "\u4E0D\u652F\u6301 {detail} \u8BF7\u6C42\uFF0C\u53EF\u4EE5\u7528 GET\u3001POST\u3001PUT\u3001PATCH\u3001DELETE\u3001HEAD\u3001OPTIONS\u3002",
    err_undefinedVariable: "\u53D8\u91CF {detail} \u6CA1\u6709\u503C\u3002\u5728\u4E0A\u9762\u52A0\u4E00\u884C @{detail} = \u503C\u3002",
    err_systemVariable: "\u4E0D\u652F\u6301\u53D8\u91CF {detail}\u3002\u53EF\u4EE5\u7528 $guid\u3001$timestamp\u3001$randomInt\u3001$datetime\u3001$localDatetime\u3002",
    err_envVariable: "\u4E0D\u8BFB\u53D6\u73AF\u5883\u53D8\u91CF {detail}\uFF0C\u514D\u5F97\u7C98\u8D34\u6765\u7684\u8BF7\u6C42\u628A\u5B83\u53D1\u51FA\u53BB\u3002\u8BF7\u5728\u4E0A\u9762\u7528 @\u540D\u5B57 = \u503C \u5199\u660E\u3002",
    err_needsResponse: "\u8FD9\u4E2A\u8BF7\u6C42\u8981\u7528\u5230\u201C{detail}\u201D\u7684\u54CD\u5E94\uFF0C\u8BF7\u5148\u53D1\u9001\u201C{detail}\u201D\u3002",
    err_emptyResponseValue: "\u54CD\u5E94\u91CC\u6CA1\u6709\u627E\u5230 {detail}\u3002",
    err_binaryRecord: "\u8FD9\u6761\u54CD\u5E94\u662F\u56FE\u7247\u6216\u538B\u7F29\u5305\u8FD9\u7C7B\u4E8C\u8FDB\u5236\u5185\u5BB9\uFF0C\u4E0D\u80FD\u5F53 Mock\u3002",
    err_portInUse: "\u7AEF\u53E3 {detail} \u88AB\u5360\u7528\u4E86\uFF0C\u8BF7\u6362\u4E00\u4E2A\u3002",
    err_tooLarge: "\u8FD9\u6761\u54CD\u5E94\u592A\u5927\uFF0C\u4E0D\u80FD\u62FF\u6765\u5F53 Mock\u3002"
  },
  en: {
    title: "PactPulse \u2014 API Client, OpenAPI Drift & Mock Studio",
    repoLabel: "Workspace path",
    repoPlaceholder: "Full path of your project folder",
    specLabel: "OpenAPI file (optional, found automatically)",
    specPlaceholder: "openapi.yaml / openapi.json",
    checkDriftBtn: "Check 3-Way Drift",
    tryExampleBtn: "Try Example",
    idleBanner: "Set a workspace path and run the check to see where backend routes, the OpenAPI file and frontend calls disagree, or click Try Example.",
    scanningBanner: "Scanning backend routes, OpenAPI spec, and frontend callers...",
    driftSummary: "Aligned {aligned}/{total} \xB7 Errors {errors} \xB7 Warnings {warnings}",
    syncScore: "Sync {score}/100",
    noScore: "No score",
    nothingToCompare: "Nothing to compare: found {backend} backend route(s), {openapi} OpenAPI operation(s) and {frontend} frontend caller(s) in {files} file(s). At least two of the three are needed. Check the repository path or set the OpenAPI path.",
    resultHeading: "Check Results",
    checked: "Done. Read {files} file(s); results are below.",
    matrixHeading: "3-Way Contract Matrix",
    copyBriefBtn: "Copy Agent Brief",
    colMethod: "Method / Path",
    colBackend: "Backend",
    colOpenApi: "OpenAPI",
    colFrontend: "Frontend calls",
    colStatus: "Status",
    findingsHeading: "Findings and Fixes",
    noFindings: "Zero drift detected \u2014 all scanned contracts are aligned.",
    briefSummary: "View the brief for coding agents",
    runnerHeading: "Request Runner",
    httpLabel: "Request text",
    demoCheckout: "Create checkout (secret headers are masked)",
    demoStream: "Stream order events (SSE)",
    httpPlaceholder: "Write a request, for example:\nGET http://127.0.0.1:3000/health\n\nSupports .http syntax (### separators, @variables, {{$guid}}) and pasted cURL commands",
    sendRequestBtn: "Send Request",
    secretMaskHint: "{key} also sends \xB7 Secrets in headers are shown as ****",
    maskedHeadersLabel: "Request Headers Sent (secrets masked)",
    responseBodyLabel: "Response Body",
    sseTimelineLabel: "SSE Event Timeline",
    mockHeading: "Local Mock Server",
    mockStopped: "Stopped",
    mockRunning: "Running ({n} routes)",
    mockToggleStart: "Start Local Mock",
    mockToggleStop: "Stop Local Mock",
    mockPreviewLabel: "Response Preview",
    mockPreviewBtn: "Preview",
    mockSendBtn: "Send to Runner",
    statusSynced: "Synced",
    statusDrifted: "Drifted",
    statusMissingBackend: "Missing Backend",
    statusUndocumented: "Undocumented",
    statusMethodMismatch: "Method Mismatch",
    missing: "missing",
    briefCopied: "Copied. Paste it to your coding agent",
    requestFailed: "Request failed: {error}",
    emptyHttp: 'Write a request above first, e.g. GET http://127.0.0.1:3000/health, or click "Try Example" to fill one in.',
    needPro: "Not started: serving a mock of your own API needs Pro. Previews, checks and requests stay free.",
    mockProHint: "Starting a mock of your own API needs Pro. Previewing responses and starting the example mock are free.",
    demoHint: "This is the result of the built-in example, and its mock can be started too. Checking your own project is also free and unlimited; starting a mock of your own API needs Pro.",
    demoLoaded: "This is the built-in checkout example. It contains a field casing drift, a missing required parameter and an unhandled 409.",
    needRepo: "Enter a workspace path first, or click Try Example.",
    uploadSpecBtn: "Upload OpenAPI File",
    removeFileBtn: "Remove File",
    dropHint: "or drop a .json / .yaml file here",
    specLoaded: "Read {name}: {n} operation(s). You can start the mock below, or set a workspace path and run the 3-way check.",
    fileTooLarge: "{name} is too large (limit 900 KB).",
    openHttpBtn: "Load .http File",
    historyBtn: "History",
    historyHint: "Stored only on this computer (last 100), secrets masked",
    historyClearBtn: "Clear History",
    historyEmpty: "No requests sent yet.",
    reuseBtn: "Reuse",
    reuseDone: "Filled in",
    reuseHint: "Filled in. Secrets are stored as ****, so type them again before sending.",
    copyResponseBtn: "Copy Response",
    recordMockBtn: "Use as Mock",
    copied: "Copied to clipboard",
    copyFailed: "Copy failed, select the text and copy it by hand",
    notSaved: "This response could not be saved to history, so it cannot be used as a mock.",
    recordedTag: "recorded",
    mockFromUpload: "Starts from: the uploaded file {name}",
    mockFromPath: "Starts from: {path}",
    mockFromRepo: "Starts from: the OpenAPI file found in the workspace path above",
    mockFromDemo: "Starts from: the built-in example spec",
    mockServing: "Serving routes from: {source}",
    sourceExample: "the built-in example",
    sourceRecorded: "recorded responses",
    err_repoMissing: "Workspace path does not exist: {detail}",
    err_repoNotDir: "That path is a file, not a folder: {detail}",
    err_specMissing: "OpenAPI file not found: {detail}",
    err_noSpec: "No OpenAPI file found. Set the OpenAPI path or upload a file, or click Try Example.",
    err_badSpec: "Could not read {detail}. It needs to be an OpenAPI 3.x or Swagger 2.0 file (JSON or YAML).",
    err_emptySpec: "{detail} has no API operations (no paths). It needs to be an OpenAPI 3.x or Swagger 2.0 file (JSON or YAML).",
    err_badRequestText: "Could not read a request from this text. Start with a line like GET http://127.0.0.1:3000/health.",
    err_badUrl: "Invalid request URL: {detail}",
    err_protocol: "Only http:// and https:// addresses are supported.",
    err_unreachable: "Could not reach {detail}",
    whyJoin: ": ",
    whyRefused: "nothing is running on that port (ECONNREFUSED)",
    whyNoHost: "the host name was not found (ENOTFOUND)",
    whyReset: "the connection was closed by the other side (ECONNRESET)",
    whyBadPort: "this port is blocked by the fetch standard, so run the service on another one",
    whyTimeout: "no answer within 10 seconds",
    err_noRecord: "No recorded response yet. Send a request first.",
    filterAll: "All {n}",
    filterIssues: "With issues {n}",
    filterPlaceholder: "Filter by path or file",
    filterLabel: "Filter routes",
    noMatch: "No routes match this filter.",
    showMore: "Show {n} more",
    specUsed: "OpenAPI file: {file}",
    specNone: "No OpenAPI file found, so only backend and frontend were compared.",
    requestPicker: "Request to send",
    sending: "Sending\u2026",
    checking: "Checking\u2026",
    starting: "Starting\u2026",
    responseHeadersLabel: "Response Headers",
    stoppedTimeout: "Still open after 10 seconds. Showing what arrived so far: {n}.",
    stoppedSize: "The response is over 8 MB. Only the beginning is shown.",
    nEvents: "{n} event(s)",
    nBytes: "{n} bytes",
    binaryBody: "Not text ({type}, {size}), so it is not shown.",
    emptyBody: "(empty response body)",
    copyUrlBtn: "Copy Address",
    mockHint: "Pages on this computer can call it directly. Add `?_mockStatus=409` to an address to get another status.",
    err_bodyFile: "The body comes from the file {detail}. Paste its contents here instead; files named in a request are not read.",
    err_form: "Multipart form uploads (curl -F) are not supported. Use JSON or a url-encoded body.",
    err_method: "{detail} requests are not supported. Use GET, POST, PUT, PATCH, DELETE, HEAD or OPTIONS.",
    err_undefinedVariable: "Variable {detail} has no value. Add a line @{detail} = value above.",
    err_systemVariable: "{detail} is not supported. Use $guid, $timestamp, $randomInt, $datetime or $localDatetime.",
    err_envVariable: "{detail} is not read, so a pasted request cannot send your environment. Define it above with @name = value.",
    err_needsResponse: 'This request uses the response of "{detail}". Send "{detail}" first.',
    err_emptyResponseValue: "{detail} was not found in the response.",
    err_binaryRecord: "This response is binary (an image or an archive) and cannot be used as a mock.",
    err_portInUse: "Port {detail} is in use. Pick another one.",
    err_tooLarge: "This response is too large to use as a mock."
  }
};
var $2 = (selector) => document.querySelector(selector);
var toastTimer;
function showToast(text2) {
  const toast = $2("#toast");
  toast.textContent = text2;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, Math.min(1e4, Math.max(5e3, text2.length * 90)));
}
async function mountAccount(info, appName, signal) {
  const query = new URLSearchParams(window.location.search);
  const hostName = query.get("host")?.trim().toLowerCase() || void 0;
  const accountMode = query.get("account") === "restore" || !purchaseAllowed(hostName) ? "restore" : "purchase";
  const host = createAccountHost({
    base: "/api/account/",
    accountMode,
    ...hostName && { hostName },
    locale: () => info.locale
  });
  const strings = accountStrings({
    appName,
    priceZh: info.priceZh,
    priceEn: info.priceEn,
    trialDays: info.trialDays,
    ...info.billingPeriod && { billingPeriod: info.billingPeriod },
    ...info.cardBillingPeriod && { cardBillingPeriod: info.cardBillingPeriod },
    ...info.subscriptionTrialDays !== void 0 && { subscriptionTrialDays: info.subscriptionTrialDays },
    ...info.refundDays !== void 0 && { refundDays: info.refundDays }
  }, OWN_ACCOUNT_TEXT);
  const ui = createAccountUi({ strings, locale: info.locale, features: FEATURES, cardAmountCents: info.cardAmountCents });
  const removeMarkup = mountAccountMarkup($2("#account-slot"), PERKS);
  ui.applyI18n(document);
  const pro = await createPro(host, ui, showToast, { signal, firstStateMs: 150, autoOpen: false });
  mountMoreTools(host, { locale: info.locale, signal });
  signal.addEventListener("abort", () => {
    host.close();
    removeMarkup();
  });
  return { host, pro, mode: accountMode, form: accountMode === "purchase" ? "popup" : "inline" };
}
async function mountPage() {
  const stop = new AbortController();
  followColorScheme(stop.signal);
  const info = await (await fetch("/api/app")).json();
  const locale = info.account?.locale ?? (typeof navigator !== "undefined" && (Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language ?? ""]).some((l) => /^zh(?:[-_.]|$)/i.test(l ?? "")) ? "zh" : "en");
  const t = (key, vars = {}) => (TEXT2[locale][key] ?? TEXT2.zh[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
  document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  document.title = t("title");
  $2("#app-name").textContent = info.name;
  $2("#app-version").textContent = info.version;
  document.querySelectorAll("[data-pp-text]").forEach((el2) => {
    el2.textContent = t(el2.dataset.ppText, { key: /Mac|iPhone|iPad/.test(navigator.platform ?? "") ? "\u2318 Enter" : "Ctrl+Enter" });
    const code = /^(.*)`(.+)`(.*)$/.exec(el2.textContent);
    if (code) {
      const mark = document.createElement("code");
      mark.textContent = code[2];
      el2.replaceChildren(code[1], mark, code[3]);
    }
  });
  document.querySelectorAll("[data-pp-placeholder]").forEach((el2) => {
    el2.placeholder = t(el2.dataset.ppPlaceholder);
  });
  document.querySelectorAll("[data-pp-label]").forEach((el2) => {
    el2.setAttribute("aria-label", t(el2.dataset.ppLabel));
  });
  const account = info.account ? await mountAccount(info.account, info.name, stop.signal) : void 0;
  const moments = account && createPromoMoments(account.host, { signal: stop.signal, slot: $2("#promo-slot"), form: account.form, labels: promoLabels(locale) });
  let promoResults = 0;
  const query = new URLSearchParams(window.location.search);
  const repoInput = $2("#repo-input");
  const specInput = $2("#spec-input");
  const httpInput = $2("#http-input");
  const btnCheckDrift = $2("#btn-check-drift");
  const btnTryExample = $2("#try-example");
  const btnCopyBrief = $2("#copy-agent-brief");
  const btnSendRequest = $2("#btn-send-request");
  const btnMockToggle = $2("#btn-mock-toggle");
  if (query.get("repo")) repoInput.value = query.get("repo");
  else if (info.defaultRepoPath) repoInput.value = info.defaultRepoPath;
  let currentDemo = false;
  let mockRunning = false;
  let currentMockUrl = "";
  let currentBrief = "";
  let lastError = "";
  let demoHttp = "";
  const named = (text2) => {
    const names = [t("demoCheckout"), t("demoStream")];
    return text2.replace(/^### .*$/gm, (line2) => names.length ? `### ${names.shift()}` : line2);
  };
  let upload;
  let lastHistoryId = "";
  const specBody = () => upload ? { openApiText: upload.text, openApiPath: upload.name } : specInput.value.trim() ? { openApiPath: specInput.value.trim() } : {};
  let foundSpec = "";
  const mockBody = () => currentDemo ? { demo: true } : { repoPath: repoInput.value.trim(), ...foundSpec && { openApiPath: foundSpec }, ...specBody() };
  function renderMockSource(status) {
    const next = currentDemo ? t("mockFromDemo") : upload ? t("mockFromUpload", { name: upload.name }) : specInput.value.trim() ? t("mockFromPath", { path: specInput.value.trim() }) : foundSpec ? t("mockFromPath", { path: foundSpec }) : t("mockFromRepo");
    const source = status?.running && status.source;
    $2("#mock-source").textContent = source ? t("mockServing", { source: source === "example" ? t("sourceExample") : source === "recorded" ? t("sourceRecorded") : source }) : next;
  }
  function whyUnreachable(detail) {
    const why = [["ECONNREFUSED", "whyRefused"], ["ENOTFOUND", "whyNoHost"], ["EAI_AGAIN", "whyNoHost"], ["ECONNRESET", "whyReset"], ["UND_ERR_SOCKET", "whyReset"], ["bad port", "whyBadPort"], ["timed out", "whyTimeout"]].find(([mark]) => detail.includes(mark));
    return why ? `${detail.replace(/ \(.*$/, "")}${t("whyJoin")}${t(why[1])}` : detail;
  }
  async function postJson(path, body, errorSlot, feature = "mock") {
    lastError = "";
    if (errorSlot) $2(errorSlot).textContent = "";
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        account?.pro.openUpgrade(feature);
        lastError = t("needPro");
        if (errorSlot) $2(errorSlot).textContent = lastError;
        else if (errorSlot === void 0) showToast(lastError);
        return void 0;
      }
      if (!res.ok) {
        lastError = data.code && TEXT2[locale][`err_${data.code}`] ? t(`err_${data.code}`, { detail: data.code === "unreachable" ? whyUnreachable(data.detail ?? "") : data.detail ?? "" }) : t("requestFailed", { error: data.error ?? String(res.status) });
        if (errorSlot) $2(errorSlot).textContent = lastError;
        else if (errorSlot === void 0) showToast(lastError);
        return void 0;
      }
      return { status: res.status, data };
    } catch (error) {
      showToast(t("requestFailed", { error: error instanceof Error ? error.message : String(error) }));
      return void 0;
    }
  }
  const nothingToCompare = (report) => t("nothingToCompare", {
    backend: report.nothingToCompare.backendRoutes,
    openapi: report.nothingToCompare.openApiOperations,
    frontend: report.nothingToCompare.frontendCallers,
    files: report.scannedFiles
  });
  function clearDriftReport() {
    clearDemoNote($2("#demo-note"));
    $2("#drift-section").classList.add("hidden");
    $2("#sync-score-badge").classList.add("hidden");
    currentBrief = "";
    $2("#agent-brief-output").value = "";
  }
  function renderNotes(report) {
    const lines = report.nothingToCompare || report.notes.some((n) => n.code === "specChosen") ? [] : [report.openApiFile ? t("specUsed", { file: report.openApiFile }) : report.openApiTitle ? t("specUsed", { file: report.openApiTitle }) : t("specNone")];
    lines.push(...report.notes.map((n) => noteText(n, locale)));
    $2("#drift-notes").replaceChildren(
      ...lines.map((text2) => {
        const li = document.createElement("li");
        li.textContent = text2;
        return li;
      })
    );
  }
  const PAGE_ROWS = 100;
  const FIRST_FINDINGS = 20;
  const FIRST_ROWS = 30;
  let matrixView = { rows: [], onlyIssues: false, query: "", limit: PAGE_ROWS };
  function renderMatrix() {
    const { rows, onlyIssues, query: query2, limit } = matrixView;
    const has = (row) => `${row.method} ${row.path} ${row.backend?.file ?? ""} ${(row.frontend ?? []).map((f) => f.file).join(" ")}`.toLowerCase().includes(query2);
    const matched = rows.filter((row) => (!onlyIssues || row.status !== "synced") && (!query2 || has(row)));
    const sides = { backend: rows.some((r) => r.backend), openapi: rows.some((r) => r.openapi) };
    for (const [id, on2, label2] of [
      ["#matrix-all", !onlyIssues, t("filterAll", { n: rows.length })],
      ["#matrix-issues", onlyIssues, t("filterIssues", { n: rows.filter((r) => r.status !== "synced").length })]
    ]) {
      $2(id).textContent = label2;
      $2(id).setAttribute("aria-pressed", String(on2));
    }
    const statusLabels = {
      synced: [t("statusSynced"), "badge-ok"],
      drifted: [t("statusDrifted"), "badge-warn"],
      missing_backend: [t("statusMissingBackend"), "badge-error"],
      undocumented: [t("statusUndocumented"), "badge-warn"],
      method_mismatch: [t("statusMethodMismatch"), "badge-error"]
    };
    const cell = (label2, lines, className = "") => {
      const td = document.createElement("td");
      td.dataset.label = label2;
      if (className) td.className = className;
      for (const [main, place] of lines) {
        const div = document.createElement("div");
        div.textContent = main;
        if (place) {
          const small = document.createElement("div");
          small.className = "place mono";
          small.textContent = place;
          div.append(small);
        }
        td.append(div);
      }
      return td;
    };
    const none = (side) => [[side ? t("missing") : "\u2013"]];
    $2("#drift-matrix-body").replaceChildren(
      ...matched.slice(0, limit).map((row) => {
        const tr = document.createElement("tr");
        const callers = row.frontend ?? [];
        const [label2, cls] = statusLabels[row.status];
        const badge = document.createElement("span");
        badge.className = `badge ${cls}`;
        badge.textContent = label2;
        const status = cell(t("colStatus"), []);
        status.append(badge);
        tr.append(
          cell(t("colMethod"), [[`${row.method} ${row.path}`]], "route mono"),
          cell(t("colBackend"), row.backend ? [[frameworkLabel(row.backend.framework), `${row.backend.file}:${row.backend.line}`]] : none(sides.backend), row.backend ? "" : "absent"),
          cell(t("colOpenApi"), row.openapi ? [[row.openapi.operationId || "\u2713"]] : none(sides.openapi), row.openapi ? "breakable" : "absent"),
          cell(t("colFrontend"), callers.length ? [...callers.slice(0, 3).map((f) => [clientLabel(f.client, locale), `${f.file}:${f.line}`]), ...callers.length > 3 ? [[`+${callers.length - 3}`]] : []] : [["\u2013"]], callers.length ? "" : "absent"),
          status
        );
        return tr;
      })
    );
    $2("#matrix-empty").classList.toggle("hidden", matched.length > 0 || rows.length === 0);
    const more = $2("#matrix-more");
    more.classList.toggle("hidden", matched.length <= limit);
    more.textContent = t("showMore", { n: Math.min(PAGE_ROWS, matched.length - limit) });
  }
  function renderFindings(report, limit) {
    const list2 = $2("#drift-findings");
    if (report.findings.length === 0) {
      const li = document.createElement("li");
      li.className = "hint";
      li.textContent = report.nothingToCompare ? nothingToCompare(report) : t("noFindings");
      list2.replaceChildren(li);
      return;
    }
    list2.replaceChildren(
      ...report.findings.slice(0, limit).map((f) => {
        const li = document.createElement("li");
        li.className = "finding-item";
        const head = document.createElement("div");
        head.className = "finding-head";
        const badge = document.createElement("span");
        badge.className = `badge ${f.severity === "error" ? "badge-error" : f.severity === "warning" ? "badge-warn" : "badge-muted"}`;
        badge.textContent = `${severityLabel(f.severity, locale)} \xB7 ${kindLabel(f.kind, locale)}`;
        const route = document.createElement("span");
        route.className = "mono breakable";
        route.textContent = `${f.method} ${f.path}`;
        head.append(badge, route);
        const [what, how] = findingText(f, locale);
        const msg = document.createElement("div");
        msg.className = "breakable";
        msg.textContent = what;
        const fix = document.createElement("div");
        fix.className = "hint breakable";
        fix.textContent = how;
        li.append(head, msg, fix);
        return li;
      })
    );
    if (report.findings.length > limit) {
      const li = document.createElement("li");
      li.append(smallButton(t("showMore", { n: Math.min(PAGE_ROWS, report.findings.length - limit) }), () => renderFindings(report, limit + PAGE_ROWS)));
      list2.append(li);
    }
  }
  function renderDriftReport(report, promo = true) {
    $2("#drift-section").classList.remove("hidden");
    const scoreBadge = $2("#sync-score-badge");
    const score = report.syncScore;
    scoreBadge.textContent = score === null ? t("noScore") : t("syncScore", { score });
    scoreBadge.className = `badge ${score === null ? "badge-muted" : score >= 85 ? "badge-ok" : score >= 60 ? "badge-warn" : "badge-error"}`;
    scoreBadge.classList.remove("hidden");
    $2("#drift-summary-text").textContent = report.nothingToCompare ? "" : t("driftSummary", {
      aligned: report.summary.alignedRoutes,
      total: report.summary.totalRoutes,
      errors: report.summary.errorCount,
      warnings: report.summary.warningCount
    });
    $2("#matrix-heading").classList.toggle("hidden", report.matrix.length === 0);
    $2("#drift-matrix").classList.toggle("hidden", report.matrix.length === 0);
    $2("#findings-heading").classList.toggle("hidden", Boolean(report.nothingToCompare));
    renderNotes(report);
    const issues = report.matrix.filter((r) => r.status !== "synced").length;
    const order = { method_mismatch: 0, missing_backend: 0, drifted: 1, undocumented: 2, synced: 3 };
    matrixView = { rows: [...report.matrix].sort((a, b) => order[a.status] - order[b.status]), onlyIssues: report.matrix.length > 30 && issues > 0, query: "", limit: FIRST_ROWS };
    $2("#matrix-filter").value = "";
    $2("#matrix-tools").classList.toggle("hidden", report.matrix.length <= 12);
    renderMatrix();
    renderFindings(report, FIRST_FINDINGS);
    currentBrief = report.agentBrief;
    $2("#agent-brief-output").value = report.agentBrief;
    if (report.demoHttp && !httpInput.value.trim()) setHttp(demoHttp = named(report.demoHttp));
    if (promo) {
      void moments?.done("contract_checked");
      moments?.opened(`contract_checked-${++promoResults}`);
    }
  }
  function renderMockState(status, preview) {
    mockRunning = status.running;
    currentMockUrl = status.url ?? "";
    const badge = $2("#mock-status-badge");
    $2("#btn-copy-mock-url").classList.toggle("hidden", !status.url);
    $2("#mock-hint").classList.toggle("hidden", !status.running);
    badge.textContent = status.running ? t("mockRunning", { n: status.routeCount }) : t("mockStopped");
    badge.className = `badge ${status.running ? "badge-ok" : "badge-muted"}`;
    btnMockToggle.textContent = status.running ? t("mockToggleStop") : t("mockToggleStart");
    $2("#mock-url-line").textContent = status.url ? `${status.url}` : "";
    renderMockSource(status);
    renderMockRoutes(status, PAGE_ROWS);
    const shown3 = Boolean(preview) || status.routes.length > 0 && Boolean($2("#mock-preview-json").textContent);
    $2("#mock-preview-box").classList.toggle("hidden", !shown3);
    if (preview) {
      $2("#mock-preview-json").textContent = `${preview.method} ${preview.path} -> ${preview.status}
${typeof preview.body === "string" ? preview.body || t("emptyBody") : JSON.stringify(preview.body, null, 2)}`;
    }
  }
  function renderMockRoutes(status, limit) {
    const list2 = $2("#mock-routes-list");
    list2.replaceChildren(
      ...status.routes.slice(0, limit).map((r) => {
        const li = document.createElement("li");
        li.className = "mock-row";
        const label2 = document.createElement("span");
        label2.className = "mono breakable";
        label2.textContent = `${r.method} ${r.path} (${r.status})${r.recorded ? ` \xB7 ${t("recordedTag")}` : ""}`;
        const actions = document.createElement("div");
        actions.className = "row-actions";
        actions.append(smallButton(t("mockPreviewBtn"), () => void previewMockRoute(r.method, r.path).then(() => reveal("#mock-preview-box"))));
        if (currentMockUrl) {
          actions.append(
            smallButton(t("mockSendBtn"), () => {
              const path = r.path.replace(/\{([^}]+)\}/g, (_, name) => /order/i.test(r.path) && /^(?:id|order)/i.test(name) ? "ord_1001" : "1");
              const withBody = r.method === "POST" || r.method === "PUT" || r.method === "PATCH";
              setHttp(`${r.method} ${currentMockUrl}${path}
${withBody ? "Content-Type: application/json\n\n{}\n" : ""}`);
              httpInput.focus();
            })
          );
        }
        li.append(label2, actions);
        return li;
      })
    );
    if (status.routes.length > limit) {
      const li = document.createElement("li");
      li.append(smallButton(t("showMore", { n: Math.min(PAGE_ROWS, status.routes.length - limit) }), () => renderMockRoutes(status, limit + PAGE_ROWS)));
      list2.append(li);
    }
  }
  async function previewMockRoute(method, path) {
    const res = await postJson(
      "/api/mock",
      {
        action: "preview",
        ...mockBody(),
        ...method && { method },
        ...path && { path }
      },
      "#mock-error"
    );
    if (res && !stop.signal.aborted) renderMockState(res.data.status, res.data.preview);
  }
  function resetMockList() {
    foundSpec = "";
    $2("#mock-error").textContent = "";
    if (mockRunning) return renderMockSource();
    renderMockState({ running: false, routeCount: 0, routes: [] });
    $2("#mock-preview-json").textContent = "";
  }
  function reveal(selector) {
    $2(selector).scrollIntoView?.({ block: "nearest" });
  }
  async function busy(button, label2, work) {
    if (button.disabled) return;
    const before = button.textContent;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    if (label2) button.textContent = label2;
    try {
      await work();
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      if (label2 && button.textContent === label2) button.textContent = before;
    }
  }
  async function runDrift(demo = false) {
    currentDemo = demo;
    if (!demo && !repoInput.value.trim()) {
      clearDriftReport();
      $2("#status-banner").textContent = t("needRepo");
      repoInput.focus();
      return;
    }
    $2("#status-banner").textContent = t("scanningBanner");
    const res = await postJson(
      "/api/drift",
      currentDemo ? { demo: true } : { repoPath: repoInput.value.trim(), ...specBody() },
      // 出错时写在状态行里，不再弹一遍
      ""
    );
    if (stop.signal.aborted) return;
    if (!res) {
      clearDriftReport();
      $2("#status-banner").textContent = lastError || t("idleBanner");
      return;
    }
    clearDemoNote($2("#demo-note"));
    const freeDemo = currentDemo && account && !account.pro.isPaidPro();
    if (currentDemo || res.data.scan?.openApiSpecs.length) {
      foundSpec = currentDemo ? "" : res.data.openApiFile ?? "";
      await previewMockRoute();
    } else resetMockList();
    if (stop.signal.aborted) return;
    $2("#status-banner").textContent = currentDemo ? t("demoLoaded") : res.data.nothingToCompare ? nothingToCompare(res.data) : t("checked", { files: res.data.scannedFiles });
    renderDriftReport(res.data, !freeDemo);
    if (freeDemo) {
      showDemoNote($2("#demo-note"), { locale, mode: account.mode, text: { hint: t("demoHint") }, onUpgrade: () => account.pro.openUpgrade("mock") });
    }
  }
  function prettyBody(data) {
    if (!/json/i.test(data.responseHeaders["content-type"] ?? "") || data.stopped) return data.body;
    try {
      if (/[:[,\s]-?\d{16,}/.test(data.body)) return data.body;
      return JSON.stringify(JSON.parse(data.body), null, 2);
    } catch {
      return data.body;
    }
  }
  let lastBody = "";
  let requestLines = [];
  function syncRequests() {
    const picker = $2("#http-request");
    const requests = parseHttpRequests(httpInput.value.slice(0, 900 * 1024));
    requestLines = requests.map((r) => r.line ?? 1);
    const labels = requests.map((r) => {
      const line2 = `${r.method} ${r.url.replace(/^https?:\/\/[^/?#]+(?=\/)/, "")}`;
      return r.name ? `${r.name} \u2014 ${line2}` : line2;
    });
    if (labels.join("\n") !== [...picker.options].map((o) => o.textContent).join("\n")) {
      const keep = Math.min(picker.selectedIndex, labels.length - 1);
      picker.replaceChildren(
        ...labels.map((label2, i) => {
          const option = document.createElement("option");
          option.value = String(i);
          option.textContent = label2;
          return option;
        })
      );
      if (keep > 0) picker.value = String(keep);
    }
    $2("#http-request-row").classList.toggle("hidden", labels.length < 2);
  }
  function followCaret() {
    if (requestLines.length < 2 || document.activeElement !== httpInput) return;
    const line2 = httpInput.value.slice(0, httpInput.selectionStart ?? 0).split("\n").length;
    const lines = httpInput.value.split("\n");
    let at = line2;
    while (at < lines.length && /^\s*(?:#|\/\/|$)/.test(lines[at - 1] ?? "") && requestLines.includes(at + 1) === false && /^\s*(?:#|\/\/|$)/.test(lines[at] ?? "")) at++;
    if (requestLines.includes(at + 1) && /^\s*(?:#|\/\/|$)/.test(lines[at - 1] ?? "")) at++;
    const index = requestLines.reduce((found, start, i) => start <= at ? i : found, 0);
    $2("#http-request").value = String(index);
  }
  function setHttp(text2) {
    httpInput.value = text2;
    $2("#request-error").textContent = "";
    $2("#http-request").replaceChildren();
    syncRequests();
  }
  async function runHttpRequest() {
    const raw = httpInput.value.trim();
    if (!raw) {
      showToast(t("emptyHttp"));
      httpInput.focus();
      return;
    }
    const requestIndex = Number($2("#http-request").value) || 0;
    const res = await postJson("/api/request", { rawHttp: httpInput.value, ...requestIndex > 0 && { requestIndex } }, "#request-error");
    if (stop.signal.aborted) return;
    if (!res) {
      $2("#request-result-box").classList.add("hidden");
      $2("#request-status").classList.add("hidden");
      $2("#request-latency").textContent = "";
      return;
    }
    const data = res.data;
    lastHistoryId = data.historyId ?? "";
    const statusBadge = $2("#request-status");
    statusBadge.textContent = `${data.status} ${data.statusText}`;
    statusBadge.className = `badge ${data.status < 400 ? "badge-ok" : "badge-error"}`;
    statusBadge.classList.remove("hidden");
    const size = t("nBytes", { n: (data.bytes ?? data.body.length).toLocaleString("en-US") });
    $2("#request-latency").textContent = `${data.latencyMs} ms \xB7 ${size}`;
    $2("#request-result-box").classList.remove("hidden");
    const headerLines = (headers) => Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join("\n");
    $2("#request-line").textContent = `${data.method} ${data.url}`;
    const sent = headerLines(data.maskedRequestHeaders);
    $2("#request-masked-headers").textContent = sent;
    $2("#request-headers-box").classList.toggle("hidden", !sent);
    $2("#response-headers").textContent = headerLines(data.responseHeaders);
    lastBody = data.binary ? "" : data.body;
    const type = data.responseHeaders["content-type"]?.split(";")[0] ?? "binary";
    $2("#request-body").textContent = data.binary ? t("binaryBody", { type, size }) : prettyBody(data) || t("emptyBody");
    $2("#btn-copy-response").classList.toggle("hidden", !lastBody);
    $2("#btn-record-mock").classList.toggle("hidden", Boolean(data.binary) || data.stopped === "size");
    $2("#request-note").textContent = data.stopped === "timeout" ? t("stoppedTimeout", { n: data.isSse ? t("nEvents", { n: data.sseEvents?.length ?? 0 }) : size }) : data.stopped === "size" ? t("stoppedSize") : "";
    const sseWrap = $2("#sse-timeline-wrap");
    const sseList = $2("#sse-timeline");
    sseList.replaceChildren();
    if (data.isSse && data.sseEvents && data.sseEvents.length > 0) {
      sseWrap.classList.remove("hidden");
      for (const ev of data.sseEvents) {
        const li = document.createElement("li");
        li.className = "sse-item mono";
        li.textContent = `#${ev.index + 1} (+${ev.elapsedMs}ms) [${ev.event ?? "message"}] ${ev.data}`;
        sseList.append(li);
      }
    } else {
      sseWrap.classList.add("hidden");
    }
    reveal("#request-line");
    if (!$2("#history-box").classList.contains("hidden")) await loadHistory();
  }
  async function toggleMock() {
    const action = mockRunning ? "stop" : "start";
    const res = await postJson("/api/mock", { action, ...mockBody() }, "#mock-error");
    if (!res || stop.signal.aborted) return;
    renderMockState(res.data.status);
    if (res.data.status.running && res.data.status.url && currentDemo) {
      if (!httpInput.value.trim() || demoHttp === httpInput.value) setHttp(demoHttp = demoHttp.replace(/^((?:GET|POST) )http:\/\/127\.0\.0\.1:\d+/gm, `$1${res.data.status.url}`));
    }
  }
  async function useAsMock(historyId) {
    if (!historyId) return showToast(t("notSaved"));
    const res = await postJson("/api/mock", { action: "start", historyId }, "#mock-error", "replay");
    if (res && !stop.signal.aborted) renderMockState(res.data.status);
  }
  function smallButton(label2, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary btn-sm";
    button.textContent = label2;
    button.addEventListener("click", onClick);
    return button;
  }
  function renderHistory(entries) {
    const list2 = $2("#history-list");
    list2.replaceChildren();
    if (entries.length === 0) {
      const li = document.createElement("li");
      li.className = "hint";
      li.textContent = t("historyEmpty");
      list2.append(li);
    }
    for (const entry of entries) {
      const li = document.createElement("li");
      li.className = "mock-row";
      const label2 = document.createElement("span");
      label2.className = "mono";
      label2.textContent = `${new Date(entry.at).toLocaleString(locale === "zh" ? "zh-CN" : "en-US", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })} ${entry.method} ${entry.url} \u2192 ${entry.status}`;
      const actions = document.createElement("div");
      actions.className = "row-actions";
      actions.append(
        smallButton(t("reuseBtn"), () => {
          const headers = Object.entries(entry.requestHeaders).map(([k, v]) => `${k}: ${v}`);
          const text2 = [`${entry.method} ${entry.url}`, ...headers, ...entry.requestBody ? ["", entry.requestBody] : []].join("\n") + "\n";
          setHttp(text2);
          showToast(t(text2.includes("****") ? "reuseHint" : "reuseDone"));
        }),
        smallButton(t("recordMockBtn"), () => void useAsMock(entry.id))
      );
      li.append(label2, actions);
      list2.append(li);
    }
  }
  async function loadHistory(clear = false) {
    const res = await fetch(
      "/api/history",
      clear ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "clear" }) } : void 0
    ).catch(() => void 0);
    if (stop.signal.aborted) return;
    if (res?.ok) renderHistory((await res.json()).entries);
  }
  function toggleHistory() {
    const box = $2("#history-box");
    const show = box.classList.contains("hidden");
    box.classList.toggle("hidden", !show);
    $2("#btn-history").setAttribute("aria-expanded", String(show));
    if (show) void loadHistory();
  }
  function copy(text2, done) {
    const failed = () => showToast(t("copyFailed"));
    void copyText(text2).then(() => showToast(done), failed);
  }
  function showUpload() {
    $2("#spec-file-name").textContent = upload?.name ?? "";
    $2("#btn-spec-clear").classList.toggle("hidden", !upload);
  }
  async function loadSpecFile(file) {
    if (file.size > 900 * 1024) {
      $2("#status-banner").textContent = t("fileTooLarge", { name: file.name });
      return;
    }
    upload = { name: file.name, text: await file.text() };
    currentDemo = false;
    specInput.value = "";
    showUpload();
    clearDriftReport();
    resetMockList();
    const res = await postJson(
      "/api/mock",
      { action: "preview", openApiText: upload.text, openApiPath: upload.name, ...repoInput.value.trim() && { repoPath: repoInput.value.trim() } },
      "#mock-error"
    );
    if (stop.signal.aborted) return;
    if (!res) {
      $2("#status-banner").textContent = lastError || t("idleBanner");
      upload = void 0;
      showUpload();
      renderMockSource();
      return;
    }
    renderMockState(res.data.status, res.data.preview);
    $2("#status-banner").textContent = t("specLoaded", { name: file.name, n: res.data.status.routes.filter((r) => !r.recorded).length });
  }
  async function loadHttpFile(file) {
    if (file.size > 900 * 1024) {
      $2("#request-error").textContent = t("fileTooLarge", { name: file.name });
      return;
    }
    setHttp(await file.text());
  }
  const listeners = [];
  const on = (target, type, handler) => {
    target.addEventListener(type, handler);
    listeners.push(() => target.removeEventListener(type, handler));
  };
  function acceptFiles(zone, input, load) {
    on(input, "change", () => {
      const file = input.files?.[0];
      if (file) void load(file);
      input.value = "";
    });
    on(zone, "dragover", (event) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      zone.classList.add("drop-target");
    });
    on(zone, "dragleave", () => zone.classList.remove("drop-target"));
    on(zone, "drop", (event) => {
      zone.classList.remove("drop-target");
      const file = event.dataTransfer?.files[0];
      if (!file) return;
      event.preventDefault();
      void load(file);
    });
  }
  const check = (demo) => busy(demo ? btnTryExample : btnCheckDrift, t("checking"), () => runDrift(demo));
  on(btnCheckDrift, "click", () => void check(false));
  on(btnTryExample, "click", () => void check(true));
  for (const input of [repoInput, specInput]) {
    on(input, "keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) void check(false);
    });
  }
  for (const [id, onlyIssues] of [["#matrix-all", false], ["#matrix-issues", true]]) {
    on($2(id), "click", () => {
      matrixView = { ...matrixView, onlyIssues, limit: PAGE_ROWS };
      renderMatrix();
    });
  }
  on($2("#matrix-filter"), "input", () => {
    matrixView = { ...matrixView, query: $2("#matrix-filter").value.trim().toLowerCase(), limit: PAGE_ROWS };
    renderMatrix();
  });
  on($2("#matrix-more"), "click", () => {
    matrixView = { ...matrixView, limit: matrixView.limit + PAGE_ROWS };
    renderMatrix();
  });
  on(btnCopyBrief, "click", () => {
    if (currentBrief) copy(currentBrief, t("briefCopied"));
  });
  const send = () => busy(btnSendRequest, t("sending"), runHttpRequest);
  on(btnSendRequest, "click", () => void send());
  on(httpInput, "keydown", (event) => {
    const key = event;
    if (key.key === "Enter" && (key.metaKey || key.ctrlKey)) {
      key.preventDefault();
      void send();
    }
  });
  on(httpInput, "input", () => {
    syncRequests();
    followCaret();
  });
  for (const type of ["click", "keyup"]) on(httpInput, type, followCaret);
  on($2("#http-request"), "change", () => {
    const line2 = requestLines[Number($2("#http-request").value)] ?? 1;
    const height = Number.parseFloat(getComputedStyle(httpInput).lineHeight) || 18;
    httpInput.scrollTop = Math.max(0, (line2 - 2) * height);
  });
  on(btnMockToggle, "click", () => void busy(btnMockToggle, mockRunning ? void 0 : t("starting"), toggleMock));
  on($2("#btn-copy-mock-url"), "click", () => copy(currentMockUrl, t("copied")));
  on($2("#btn-history"), "click", toggleHistory);
  on($2("#btn-history-clear"), "click", () => void loadHistory(true));
  on($2("#btn-copy-response"), "click", () => copy(lastBody, t("copied")));
  on($2("#btn-record-mock"), "click", () => void useAsMock(lastHistoryId));
  on(repoInput, "input", () => {
    currentDemo = false;
    resetMockList();
  });
  on(specInput, "input", () => {
    currentDemo = false;
    upload = void 0;
    showUpload();
    resetMockList();
  });
  on($2("#btn-spec-clear"), "click", () => {
    upload = void 0;
    showUpload();
    resetMockList();
    $2("#status-banner").textContent = t("idleBanner");
  });
  acceptFiles($2("#toolbar-card"), $2("#spec-file"), loadSpecFile);
  acceptFiles(httpInput, $2("#http-file"), loadHttpFile);
  renderMockSource();
  if (account) {
    const showProHint = () => $2("#mock-pro-hint").classList.toggle("hidden", account.pro.isPro());
    account.pro.onChange(showProHint);
    showProHint();
  }
  syncRequests();
  if (query.get("demo") === "1") {
    void runDrift(true);
  }
  return {
    ...account && { account: { host: account.host, pro: account.pro } },
    dispose() {
      for (const remove of listeners) remove();
      account?.pro.dispose();
      stop.abort();
    }
  };
}

// web/main.ts
void mountPage();
