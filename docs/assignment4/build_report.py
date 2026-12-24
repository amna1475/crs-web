"""Builds A4_fa23-bcs-016.pdf.  Usage: python docs/assignment4/build_report.py

Optional files in docs/assignment4/evidence/ are picked up automatically:
  devtool-before.jpeg, devtools-live-after.png   DevTools Network tab screenshots
  live-headers-after.txt                          curl -sSI of the redeployed site
"""
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (CondPageBreak, Image, PageBreak, Paragraph, Preformatted,
                                KeepTogether, SimpleDocTemplate, Spacer, Table, TableStyle)

NAME, REG, SECTION = "Amna Bibi", "FA23-BCS-016", "BCS-7A"
LIVE = "https://crs-web-sepia.vercel.app/"
REPO = "https://github.com/amna1475/crs-web/tree/assignment4-security"

HERE = Path(__file__).parent
EV = HERE / "evidence"
OUT = HERE / f"A4_{REG}.pdf"
WIDTH = A4[0] - 4 * cm

ss = getSampleStyleSheet()
body = ParagraphStyle("b", parent=ss["Normal"], fontName="Helvetica", fontSize=9.4, leading=11.8, spaceAfter=3)
h1 = ParagraphStyle("h1", parent=ss["Heading1"], fontSize=14, leading=17, spaceBefore=6, spaceAfter=6)
h2 = ParagraphStyle("h2", parent=ss["Heading2"], fontSize=11.5, leading=14, spaceBefore=8, spaceAfter=4)
cap = ParagraphStyle("cap", parent=body, fontName="Helvetica-Oblique", fontSize=8.5, leading=11, spaceAfter=7)
code = ParagraphStyle("code", fontName="Courier", fontSize=7, leading=8.2)
cell = ParagraphStyle("cell", parent=body, fontSize=8.6, leading=10.6, spaceAfter=0)
centre = ParagraphStyle("c", parent=body, alignment=TA_CENTER, fontSize=12, leading=18)

story = []


def P(text, style=body):
    story.append(Paragraph(text, style))


def H(text, style=h1):
    story.append(CondPageBreak(3.5 * cm))
    P(text, style)


def box(flowable, fill="#f4f5f7", border="#c9ced6"):
    t = Table([[flowable]], colWidths=[WIDTH])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(fill)),
                           ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor(border))]))
    story.append(t)
    story.append(Spacer(1, 4))


def C(snippet):
    box(Preformatted(snippet.strip("\n"), code))


def concern(title, what, how, bad, fix, gap):
    H(title, h2)
    P(f"<b>What it is.</b> {what}")
    P(f"<b>In Next.js.</b> {how}")
    P("<b>Vulnerable example</b>")
    C(bad)
    P("<b>Mitigation</b>")
    C(fix)
    P(f"<b>What the mitigation does not stop.</b> {gap}")


def pair(before, after, cap_before, cap_after, keep=None):
    """Before and after terminal output side by side."""
    small = ParagraphStyle("s", parent=code, fontSize=6.6, leading=7.9)

    def block(name):
        out = []
        for line in (EV / name).read_text(encoding="utf-8", errors="replace").strip().splitlines():
            if keep and not keep(line):
                continue
            while len(line) > 58:
                cut = line.rfind(" ", 20, 58)
                cut = cut if cut > 0 else 58
                out.append(line[:cut])
                line = "   " + line[cut:].lstrip()
            out.append(line)
        return Preformatted("\n".join(out), small)

    t = Table([[block(before), block(after)], [Paragraph(cap_before, cap), Paragraph(cap_after, cap)]],
              colWidths=[WIDTH / 2] * 2)
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eef1f4")),
                           ("LINEAFTER", (0, 0), (0, 0), 3, colors.white),
                           ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5)]))
    story.append(KeepTogether(t))


def terminal(name, caption, keep=None):
    lines = (EV / name).read_text(encoding="utf-8", errors="replace").strip().splitlines()
    if keep:
        lines = [l for l in lines if keep(l)]
    wrapped = []
    for line in lines:
        while len(line) > 98:
            wrapped.append(line[:98])
            line = "    " + line[98:]
        wrapped.append(line)
    story.append(CondPageBreak(min(len(wrapped) * 9.6 + 40, 12 * cm)))
    box(Preformatted("\n".join(wrapped), code), fill="#eef1f4")
    P(caption, cap)


def screenshot(name, caption, how):
    path = EV / name
    if path.exists():
        w, h = ImageReader(str(path)).getSize()
        scale = min(WIDTH / w, 5 * cm / h)
        story.append(Image(str(path), w * scale, h * scale))
        P(caption, cap)
    else:
        box(Paragraph(f"<b>SCREENSHOT STILL TO BE ADDED: {name}</b><br/>{how}", cell), "#fff4ce", "#b58900")


# ---------------------------------------------------------------- title page
story.append(Spacer(1, 5 * cm))
P("CSC337 Advanced Web Technologies", centre)
P("Assignment 4", centre)
story.append(Spacer(1, 0.6 * cm))
P("<b>Security Concerns of a Next.js Frontend Application<br/>and Their Mitigation</b>",
  ParagraphStyle("t", parent=centre, fontSize=18, leading=24))
story.append(Spacer(1, 2 * cm))
P(f"Name: {NAME}<br/>Registration No.: {REG}<br/>Section: {SECTION or '______________'}", centre)
story.append(Spacer(1, 1 * cm))
P(f'Deployed application (Assignment 3):<br/><link href="{LIVE}" color="blue">{LIVE}</link>', centre)
P(f'Source code:<br/><link href="{REPO}" color="blue">{REPO}</link>', centre)
story.append(PageBreak())

# ---------------------------------------------------------------- introduction
H("1. Introduction")
P("A Next.js application is not only a frontend. The same project renders in the browser, renders on the server, and "
  "exposes HTTP endpoints through Route Handlers and Server Actions. Code that looks like one program therefore crosses "
  "a trust boundary: everything sent to the browser is public, and everything received from it is untrusted. A mistake on "
  "either side can leak secrets, expose other users' data or let an attacker act as someone else.")
P("This report covers nine concerns (Part A) and then applies six mitigations to CRS Web, a course registration system "
  "built with Next.js 15 (App Router), React 19 and TypeScript and deployed on Vercel (Part B). CRS Web uses an "
  "in-memory demo data store, so the findings concern the application layer and not a database. Code in Part A "
  "illustrates each mistake; Part B states which of them were actually present.")

# ---------------------------------------------------------------- Part A
H("2. Part A: Security concerns and mitigations")

concern("2.1 Cross-Site Scripting (XSS)",
  "XSS happens when attacker-controlled text is interpreted by the browser as code. The script then runs with the "
  "victim's session and can read the page or send requests as that user.",
  "React escapes text placed in JSX, so <font name='Courier'>{comment}</font> is safe by default [4]. The protection "
  "ends at <font name='Courier'>dangerouslySetInnerHTML</font>, direct DOM writes, third-party HTML and URL attributes. "
  "React 19 blocks <font name='Courier'>javascript:</font> URLs, but it does not judge where any other URL leads.",
  """
export default function Review({ html, website }) {
  return (<>
    <div dangerouslySetInnerHTML={{ __html: html }} />  {/* runs onerror=... */}
    <a href={website}>Website</a>                       {/* any scheme or host */}
  </>);
}""",
  """
import DOMPurify from 'isomorphic-dompurify';
const safeUrl = (u) => (/^https:\\/\\//i.test(u) ? u : '#');

<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
<a href={safeUrl(website)} rel="noopener noreferrer">Website</a>
// plus a Content-Security-Policy header as a second layer [2]""",
  "Sanitising does not help if the HTML is changed after it was cleaned or if the sanitiser has a bypass. An https link "
  "can still lead to a phishing page, and a CSP that allows inline scripts does not block injected inline script.")

concern("2.2 Exposed secrets and environment variables",
  "A secret such as an API key or signing key reaches someone who should not have it. Whoever holds it can call the "
  "service or forge data as the application.",
  "Variables prefixed <font name='Courier'>NEXT_PUBLIC_</font> are written into the JavaScript bundle at build time [3]. "
  "Other variables stay on the server, but a Client Component that needs a key tempts developers to add the prefix.",
  """
'use client';
export function Search() {
  const key = process.env.NEXT_PUBLIC_API_KEY;   // visible in DevTools > Sources
  return <button onClick={() =>
    fetch('https://api.example.com/search', { headers: { 'x-api-key': key } })}>Go</button>;
}""",
  """
// app/api/search/route.ts  (runs only on the server)
export async function GET() {
  const res = await fetch('https://api.example.com/search', {
    headers: { 'x-api-key': process.env.API_KEY! },   // no NEXT_PUBLIC_ prefix
  });
  return Response.json(await res.json());
}
// the Client Component calls fetch('/api/search')""",
  "Anyone can still call the proxy route and spend the key's quota unless it has its own authorisation and rate limit. "
  "A key that was already published stays compromised until it is rotated.")

concern("2.3 Data leakage across the Server and Client boundary",
  "The server sends more data to the browser than the page displays. The extra fields are readable even though they "
  "never appear on screen.",
  "Props passed from a Server Component to a Client Component are serialised into the React Server Component payload, "
  "which is part of the response [1]. Passing a whole database record is short to write, so it is an easy mistake.",
  """
// app/profile/page.tsx (Server Component)
const user = await db.user.findUnique({ where: { id } });
return <ProfileCard user={user} />;   // passwordHash, role, phone all sent""",
  """
// lib/dal.ts  (data access layer)
import 'server-only';
export async function getProfile(id: string) {
  const u = await db.user.findUnique({ where: { id }, select: { name: true, email: true } });
  return u && { name: u.name, email: u.email };   // only what the UI needs
}""",
  "A data access layer does not check who is asking unless that check is written into it, and code that bypasses the "
  "layer and queries the database directly gets no protection.")

concern("2.4 Authentication and session handling",
  "Authentication proves who the user is; the session remembers it. A stolen, forged or never-expiring token lets "
  "another person act as that user.",
  "Next.js has no built-in login, so the developer chooses token storage. A token in <font name='Courier'>localStorage</font> "
  "can be read by any script on the page; an <font name='Courier'>HttpOnly</font> cookie cannot. Hiding a button in the UI "
  "is not authorisation, because requests can be sent without the UI [10].",
  """
const { token } = await (await fetch('/api/auth/login', opts)).json();
localStorage.setItem('token', token);     // readable by any injected script
{user.isAdmin && <DeleteButton />}        // hides the button, protects nothing""",
  """
res.cookies.set('session', signedTokenWithExpiry, {
  httpOnly: true,        // not readable from JavaScript
  secure: true,          // HTTPS only
  sameSite: 'lax',       // not sent on most cross-site requests
  maxAge: 60 * 60 * 8,   // and the server also checks the signed expiry [7]
  path: '/',
});""",
  "An XSS flaw can still send requests with the cookie attached without reading it. A signed, stateless token cannot be "
  "revoked before it expires, so signing out does not invalidate a copy that was already stolen.")

concern("2.5 Authorization in middleware, pages and APIs",
  "Authorization decides what an authenticated user may do. When it is missing on any path to the data, users reach "
  "records or actions that are not theirs.",
  "Middleware can redirect anonymous users before a page renders, which makes it tempting as the only check. In 2025, "
  "CVE-2025-29927 showed the risk: a crafted <font name='Courier'>x-middleware-subrequest</font> header made Next.js skip "
  "middleware. It was fixed in 12.3.5, 13.5.9, 14.2.25 and 15.2.3 [9]. The lesson is that one outer gate must not be the "
  "only control.",
  """
// middleware.ts is the only protection
export const config = { matcher: ['/api/admin/:path*'] };
// app/api/admin/users/route.ts
export async function GET() { return Response.json(await db.user.findMany()); }""",
  """
export async function GET() {
  const session = await getSession();              // verify again, next to the data
  if (!session) return new Response(null, { status: 401 });
  if (session.role !== 'admin') return new Response(null, { status: 403 });
  return Response.json(await listUsersForAdmin());
}""",
  "A role check does not stop one permitted user from reading another's record by changing an ID; each query must also "
  "check ownership. New handlers are unprotected until someone adds the check.")

concern("2.6 Cross-Site Request Forgery (CSRF)",
  "Another website makes the victim's browser send a state-changing request. The browser attaches the session cookie, "
  "so the server treats the request as genuine.",
  "It applies to cookie sessions. Server Actions accept only POST and compare the Origin header with the Host [1]. Custom "
  "Route Handlers get no such check; they rely on <font name='Courier'>SameSite</font> cookies and what you add [6].",
  """
// a GET that changes data: SameSite=Lax still sends the cookie on a top-level link
export async function GET(req: Request) {
  const session = await getSession();
  await dropCourse(session.userId, new URL(req.url).searchParams.get('code'));
  return Response.json({ ok: true });
}""",
  """
export async function POST(req: Request) {          // state changes never use GET
  if (req.headers.get('origin') !== process.env.APP_ORIGIN)
    return new Response(null, { status: 403 });
  // for higher-risk actions also require an anti-CSRF token [6]
  ...
}""",
  "Origin checks, tokens and SameSite do not help against XSS on the site itself, because that script is same-origin. "
  "SameSite also treats sibling subdomains as the same site.")

concern("2.7 Insecure Route Handlers and input validation",
  "A handler trusts the request body, query or headers. Wrong types crash it, extra fields change things they should "
  "not, and unlimited requests allow guessing.",
  "Every file named <font name='Courier'>route.ts</font> is a public endpoint. TypeScript types are erased at run time, "
  "so <font name='Courier'>req.json()</font> can return anything, including <font name='Courier'>null</font>.",
  """
export async function POST(req: Request) {
  const data = await req.json();                 // may be null or any shape
  await db.user.update({ where: { id }, data }); // mass assignment: role: 'admin'
  return Response.json({ ok: true });
}""",
  """
const Body = z.strictObject({ name: z.string().min(1).max(80) });   // no extra keys
const parsed = Body.safeParse(await req.json().catch(() => undefined));
if (!parsed.success) return Response.json({ error: 'INVALID_INPUT' }, { status: 400 });
await db.user.update({ where: { id: session.userId }, data: parsed.data });
// plus a rate limit on sensitive routes, answering 429""",
  "A schema checks shape, not meaning: a well-formed request can still be unauthorised or break a business rule. An "
  "IP-based limit does not stop guessing spread across many addresses.")

concern("2.8 Security headers and clickjacking",
  "Response headers tell the browser what a page may load and who may frame it. Without them, an attacker can overlay "
  "the site in an invisible frame and collect clicks, and injected content has fewer obstacles.",
  "Next.js does not set these headers by default, and it adds <font name='Courier'>X-Powered-By</font>. They are set in "
  "<font name='Courier'>next.config.js</font> or middleware [2], [8].",
  """
/** next.config.mjs */
const nextConfig = { reactStrictMode: true };   // no CSP, frame or nosniff headers
export default nextConfig;""",
  """
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'Content-Security-Policy', value: "default-src 'self'; frame-ancestors 'none'; ..." },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      // X-Frame-Options, Referrer-Policy, Strict-Transport-Security, Permissions-Policy
    ] }];
  },
};""",
  "Headers are instructions to the browser only; they do nothing against direct API calls from curl or a script, and a "
  "loose policy gives much less protection than its presence suggests.")

concern("2.9 Vulnerable and malicious dependencies",
  "A package the application installs contains a known flaw or deliberately harmful code. It runs with the same rights "
  "as the application's own code.",
  "A Next.js project installs hundreds of indirect packages, and they run during the build, on the server and in the "
  "browser. Framework flaws such as CVE-2025-29927 arrive the same way.",
  """
"dependencies": { "next": "latest", "some-tiny-helper": "*" }
# no lock file committed; CI runs `npm install` and takes whatever is newest""",
  """
# commit package-lock.json, then in CI:
npm ci                          # install exactly what is locked
npm audit --omit=dev            # report known flaws in shipped packages [11]
# update Next.js and React promptly; review new packages before adding them""",
  "<font name='Courier'>npm audit</font> knows only published advisories. A newly compromised or malicious package "
  "passes it, and a lock file will faithfully reinstall a bad version that was locked.")

# ---------------------------------------------------------------- summary table
story.append(PageBreak())
H("3. Summary table")
rows = [["Concern", "Attack impact", "Mitigation", "OWASP Top 10:2025 category [5]"],
        ["Cross-Site Scripting", "Script runs as the victim; data theft, actions in their name", "JSX escaping, sanitising, URL allow-list, CSP", "A05 Injection"],
        ["Exposed secrets", "Attacker uses the key or forges data", "No NEXT_PUBLIC_ on secrets, server-side calls, rotation", "A02 Security Misconfiguration"],
        ["Server/Client data leakage", "Private fields readable in the response", "Data access layer, return only needed fields", "A01 Broken Access Control"],
        ["Authentication and sessions", "Account takeover", "HttpOnly, Secure, SameSite cookie; signed expiry; strong secret", "A07 Authentication Failures"],
        ["Missing authorization", "Access to other users' data or admin actions", "Check in Route Handler and data layer, not middleware alone", "A01 Broken Access Control"],
        ["CSRF", "Unwanted actions using the victim's session", "No state change on GET, Origin check, SameSite, tokens", "A01 Broken Access Control"],
        ["Route Handler input", "Crashes, mass assignment, password guessing", "Strict schema, 400 responses, rate limit", "A05 Injection; A06 Insecure Design; A10 Mishandling of Exceptional Conditions"],
        ["Headers and clickjacking", "Tricked clicks, weaker defence against injection", "CSP, frame-ancestors, nosniff, HSTS and related headers", "A02 Security Misconfiguration"],
        ["Dependencies", "Code execution or data theft through a package", "Lock file, npm ci, npm audit, updates, review", "A03 Software Supply Chain Failures (2021: Vulnerable and Outdated Components)"]]
table = Table([[Paragraph(f"<b>{c}</b>" if i == 0 else c, cell) for c in r] for i, r in enumerate(rows)],
              colWidths=[WIDTH * f for f in (0.19, 0.25, 0.32, 0.24)], repeatRows=1)
table.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#9aa3af")),
                           ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dde3ea")),
                           ("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
story.append(table)

# ---------------------------------------------------------------- Part B
H("4. Part B: Practical evidence on CRS Web")
P("\"Before\" is the code deployed for Assignment 3; \"after\" is the branch <font name='Courier'>assignment4-security</font>. "
  "The terminal output below was captured from local production builds (<font name='Courier'>next build</font> and "
  "<font name='Courier'>next start</font>) by <font name='Courier'>docs/assignment4/evidence.sh</font>. The application had "
  "no <font name='Courier'>dangerouslySetInnerHTML</font> and no secret with a public prefix, so no fix is claimed for "
  "those. The registration handler already checked the session itself and returns 401 without one.")

H("4.1 Security headers and Content-Security-Policy", h2)
P("<b>Problem.</b> Responses had no CSP, frame protection, <font name='Courier'>nosniff</font>, referrer or permissions "
  "policy, and announced <font name='Courier'>X-Powered-By: Next.js</font>.")
P("<b>Change.</b> Added <font name='Courier'>headers()</font> with six security headers and "
  "<font name='Courier'>poweredByHeader: false</font> to <font name='Courier'>next.config.mjs</font>.")
keep = lambda l: l.split(":")[0].lower() not in {"date", "connection", "keep-alive", "vary", "etag", "content-length",
                                                  "x-nextjs-cache", "x-nextjs-prerender", "x-nextjs-stale-time"}
pair("headers-before.txt", "headers-after.txt",
     "Figure 1. Before: /login headers (local build). X-Powered-By present, no security headers.",
     "Figure 2. After: six security headers sent, X-Powered-By gone (local build).", keep)
screenshot("devtool-before.jpeg", "Figure 3. Before: DevTools Network tab on the live site.",
           f"Before redeploying: open {LIVE}login, press F12, Network, reload, click the 'login' request, screenshot Headers.")
screenshot("devtools-live-after.png", "Figure 4. After redeployment: DevTools Network tab on the live Vercel URL.",
           "After redeploying: repeat the same steps and screenshot the new response headers.")
if (EV / "live-headers-after.txt").exists():
    terminal("live-headers-after.txt", f"Figure 5. Response headers from the live URL {LIVE} after redeployment.", keep)
P("<b>Remaining limit.</b> <font name='Courier'>script-src</font> still allows <font name='Courier'>'unsafe-inline'</font> "
  "because Next.js emits inline scripts on statically rendered pages. A nonce would close this but would force dynamic "
  "rendering [2].")

H("4.2 Input validation in Route Handlers", h2)
P("<b>Problem.</b> A JSON body of <font name='Courier'>null</font> crashed both the login and register handlers with 500. "
  "Registration converted any value with <font name='Courier'>String()</font>, so an array with an extra "
  "<font name='Courier'>role</font> field was accepted with 200.")
P("<b>Change.</b> Added strict zod schemas in <font name='Courier'>src/lib/schemas.ts</font>:")
C("""
export const loginSchema = z.strictObject({
  email: z.email().max(254), password: z.string().min(1).max(128),
});
export const registerSchema = z.strictObject({ code: z.string().regex(/^[A-Z]{3}\\d{3}$/) });
// in each handler
if (!body.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });""")
pair("validation-login-before.txt", "validation-login-after.txt",
     "Figure 6. Login before: null gives 500; wrong types are processed as a login attempt.",
     "Figure 7. Login after: every malformed body gets 400.")
pair("validation-register-before.txt", "validation-register-after.txt",
     "Figure 8. Register before: 500 for null; an array with an extra field gets 200.",
     "Figure 9. Register after: 400 for both; without a cookie still 401.")

H("4.3 Rate limiting on the login route", h2)
P("<b>Problem.</b> The login route accepted unlimited password guesses.")
P("<b>Change.</b> <font name='Courier'>src/lib/rateLimit.ts</font> allows five failed attempts per client per minute and "
  "then answers 429 with <font name='Courier'>Retry-After</font>. Successful logins are not counted.")
pair("ratelimit-before.txt", "ratelimit-after.txt",
     "Figure 10. Before: every guess is processed.", "Figure 11. After: attempt six onwards gets 429.")
P("<b>Remaining limit.</b> Counters are held in memory, so each Vercel instance counts separately and a restart clears "
  "them. A production system needs a shared store.")

H("4.4 Dependency audit", h2)
P("<b>Problem.</b> <font name='Courier'>npm audit</font> reported 24 vulnerabilities (19 moderate, 5 high). With "
  "development packages excluded it reported two: PostCSS (high), which Next.js 15 pins at 8.4.31, and Next.js itself "
  "through that dependency.")
P("<b>Change.</b> An override in <font name='Courier'>package.json</font> moves PostCSS to 8.5.35 without the breaking "
  "upgrade to Next.js 16 that <font name='Courier'>npm audit fix --force</font> proposed. The build and tests pass.")
C('"overrides": { "postcss": "^8.5.35" }')
summary = lambda l: "vulnerabilities" in l
pair("audit-before.txt", "audit-after.txt",
     "Figure 12. Before: full audit total.", "Figure 13. After: full audit total.", summary)
terminal("audit-prod-after.txt", "Figure 14. After: <font name='Courier'>npm audit --omit=dev</font>, the packages that ship.")
P("<b>Documented, not fixed.</b> The remaining 22 findings are in the Jest and jsdom test tooling "
  "(<font name='Courier'>glob</font>, <font name='Courier'>minimatch</font>, <font name='Courier'>parse5</font> and their "
  "parents). They are not part of the deployed application; the offered fixes are breaking downgrades.")

H("4.5 Session signing secret and expiry", h2)
P("<b>Problem.</b> If <font name='Courier'>AUTH_SECRET</font> was missing, sessions were signed with a fallback string "
  "written in the public repository, so anyone could forge a session for any email. Tokens also carried no expiry; only "
  "the cookie's <font name='Courier'>maxAge</font> limited them, which an attacker can ignore.")
P("<b>Change.</b> Production now has no fallback: without the secret, login answers 503 and no token is accepted. The "
  "expiry time is part of the signed token and checked on the server.")
C("""
// before
const secret = () => process.env.AUTH_SECRET ?? 'dev-only-secret';
// after
if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
return process.env.NODE_ENV === 'production' ? null : 'dev-only-secret';
...
if (Number(expires) * 1000 <= now) return null;""")
pair("forge-before.txt", "forge-after.txt",
     "Figure 15. Before (secret unset): a forged cookie opens the dashboard.",
     "Figure 16. After (secret unset): the forged cookie is redirected to /login (307).")
P("<b>Remaining limit.</b> A weak secret can still be guessed, and a stolen token stays valid until it expires.")

H("4.6 Login required for courses", h2)
P("<b>Problem.</b> Clicking the Courses tab while signed out opened the course list. Only the dashboard checked the "
  "session, and <font name='Courier'>/api/courses</font> answered anyone.")
P("<b>Change.</b> The page redirects to <font name='Courier'>/login</font> and the Route Handler checks the session "
  "itself and returns 401, so the data is protected even if the page is bypassed.")
pair("access-before.txt", "access-after.txt", "Figure 17. Before (live site): courses open without a cookie.",
     "Figure 18. After (local build): 307 redirect for the page, 401 for the API.")
P("<b>Remaining limit.</b> The home page still shows the public course and seat totals.")

# ---------------------------------------------------------------- conclusion
H("5. Conclusion")
P("The two concerns I consider most important are <b>authorization</b> and <b>the server and client boundary</b> "
  "(including secrets). Authorization comes first because Next.js offers several places to check access (middleware, "
  "pages, Route Handlers, Server Actions) and protecting one does not protect the others; CVE-2025-29927 showed that even "
  "the framework's own gate can fail. The boundary comes second because it is specific to this kind of framework: server "
  "and browser code sit side by side, and a single prop or prefix publishes data without any visible error.")
P("The work on CRS Web also showed that ordinary omissions matter: a request body of <font name='Courier'>null</font> "
  "crashed two endpoints, and a convenient development fallback became a way to forge logins. The tests did not cover "
  "either case. Each mitigation here reduces one risk and leaves another, so they are useful in layers.")

# ---------------------------------------------------------------- references
story.append(PageBreak())
H("References")
refs = [
    ("Vercel, \"How to think about data security in Next.js\", Next.js documentation.", "https://nextjs.org/docs/app/guides/data-security"),
    ("Vercel, \"Content Security Policy\", Next.js documentation.", "https://nextjs.org/docs/app/guides/content-security-policy"),
    ("Vercel, \"Environment variables\", Next.js documentation.", "https://nextjs.org/docs/app/guides/environment-variables"),
    ("Meta, \"Common components (e.g. &lt;div&gt;)\", React documentation.", "https://react.dev/reference/react-dom/components/common"),
    ("OWASP Foundation, \"OWASP Top 10:2025\".", "https://owasp.org/Top10/2025/"),
    ("OWASP, \"Cross-Site Request Forgery Prevention Cheat Sheet\".", "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html"),
    ("OWASP, \"Session Management Cheat Sheet\".", "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html"),
    ("OWASP, \"HTTP Security Response Headers Cheat Sheet\".", "https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html"),
    ("GitHub Advisory Database, \"Authorization bypass in Next.js middleware\", GHSA-f82v-jwr5-mffw, 2025.", "https://github.com/advisories/GHSA-f82v-jwr5-mffw"),
    ("Vercel, \"Authentication\", Next.js documentation.", "https://nextjs.org/docs/app/guides/authentication"),
    ("npm, \"npm-audit\", npm CLI documentation.", "https://docs.npmjs.com/cli/commands/npm-audit"),
]
for i, (text, url) in enumerate(refs, 1):
    P(f'[{i}] {text} <link href="{url}" color="blue">{escape(url)}</link>')


def footer(canvas, doc):
    if doc.page > 1:
        canvas.setFont("Helvetica", 8)
        canvas.drawCentredString(A4[0] / 2, 1.1 * cm, str(doc.page - 1))


SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.4 * cm,
                  bottomMargin=1.6 * cm, title="Assignment 4", author=NAME).build(list(story), onLaterPages=footer)
print(OUT)
