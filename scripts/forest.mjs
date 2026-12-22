// Draws my last year on GitHub as a forest: one tree for each day with a contribution.
// Runs every day in .github/workflows/forest.yml. To try it here: GITHUB_TOKEN=$(gh auth token) node scripts/forest.mjs out
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [out = "out"] = process.argv.slice(2);
const login = process.env.GITHUB_REPOSITORY_OWNER ?? "Tayyab-Ali-786";
const asset = (name) => readFileSync(new URL(`../assets/forest/${name}`, import.meta.url)).toString("base64");
const webp = (name) => `data:image/webp;base64,${asset(`${name}.webp`)}`;
const r = (n) => +n.toFixed(1);

async function calendar() {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json", "user-agent": "forest" },
    body: JSON.stringify({
      query: "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date weekday contributionCount}}}}}}",
      variables: { login },
    }),
  });
  const json = await res.json();
  const weeks = json.data?.user?.contributionsCollection.contributionCalendar.weeks;
  if (!(weeks?.length > 1)) throw new Error(`No calendar for ${login}: ${res.status} ${JSON.stringify(json.errors ?? json.message ?? "")}`);
  return weeks.map((w) => w.contributionDays);
}

// frame: the size of one of the 8 walking pictures in pip-day.webp and pip-night.webp
const LOOKS = {
  day: { frame: [155, 196], ink: "#14303c", hill: ["#f3d6b3", "#dba07c"], far: "#e9c4a2", shadow: "#7d4f4a", seed: "#a8694f", haze: "#f7dfc0" },
  night: { frame: [101, 205], ink: "#ffffff", hill: ["#4257a3", "#161f4d"], far: "#344788", shadow: "#060b2b", seed: "#8fa3e6", haze: "#4d63a8" },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function forest(weeks, look, { W, H, title, small, note, x0, top, row, tall, pip }) {
  const c = LOOKS[look], step = (W - x0 * 2) / (weeks.length - 1);
  const days = weeks.flat(), total = days.reduce((n, d) => n + d.contributionCount, 0), active = days.filter((d) => d.contributionCount).length;
  // One huge day shouldn't turn the rest into bushes, so height follows the square root
  const most = Math.sqrt(Math.max(1, ...days.map((d) => d.contributionCount)));
  const rows = Array.from({ length: 7 }, () => []);
  weeks.forEach((week, i) => week.forEach((d) => {
    const near = 0.78 + d.weekday * 0.037; // Sundays stand at the back, Saturdays in front
    const x = x0 + i * step + ((d.weekday * 37) % 10) / 10 * step * 0.5 - step * 0.25, y = top + d.weekday * row + Math.sin(i * 0.35 + 1) * 2.5;
    if (!d.contributionCount) return rows[d.weekday].push(`<circle cx="${r(x)}" cy="${r(y)}" r="${r(0.9 * near)}" fill="${c.seed}" opacity=".45"/>`);
    const h = tall * near * (0.34 + 0.66 * Math.sqrt(d.contributionCount) / most), w = Math.min(h * 0.3, 11 + h * 0.13);
    rows[d.weekday].push(`<ellipse cx="${r(x + w * 0.45)}" cy="${r(y)}" rx="${r(w * 0.8)}" ry="${r(w * 0.16)}" fill="${c.shadow}" opacity=".22"/><use href="#t${(i * 5 + d.weekday * 3) % 4}" transform="translate(${r(x - w / 2)} ${r(y - h)}) scale(${(w / 48).toFixed(3)} ${(h / 160).toFixed(3)})"/>`);
  }));
  // Label each month where it starts, unless the next one starts right behind it
  const month = (week) => +week[0].date.slice(5, 7) - 1;
  const starts = weeks.map((_, i) => i).filter((i) => !i || month(weeks[i]) !== month(weeks[i - 1]));
  const months = starts.filter((i, n) => (starts[n + 1] ?? weeks.length + 1) - i > 2)
    .map((i) => `<text x="${r(x0 + i * step - 4)}" y="${H - 14}" font-size="${note * 0.82}" font-weight="500" opacity=".85">${MONTHS[month(weeks[i])]}</text>`).join("");
  const span = weeks.length > 40 ? "the last year" : "the last six months";
  const label = `${total} contributions in ${span}`, about = `${active} trees, one for each day I was active. Taller trees are busier days.`;
  const hill = (y, a) => `M0 ${y + a}C${W * 0.25} ${y - a} ${W * 0.45} ${y - a} ${W * 0.62} ${y}S${W * 0.9} ${y + a} ${W} ${y - a * 0.4}V${H}H0Z`;
  const [fw, fh] = c.frame, pw = pip * fw / fh, k = Math.max(W, 846) / 846;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}. ${about}"><title>${label}. ${about}</title>
<style>@font-face{font-family:H;src:url(data:font/woff2;base64,${asset("host-grotesk.woff2")}) format("woff2");font-weight:300 800}text{font-family:H,system-ui,sans-serif;fill:${c.ink}}
.go{transform:translateX(${r(W * 0.6)}px)}@media (prefers-reduced-motion:no-preference){.go{animation:go ${Math.round(W / 24)}s linear infinite}.step{animation:step .8s steps(8) infinite}}
@keyframes go{from{transform:translateX(${r(-pw - 20)}px)}to{transform:translateX(${W + 10}px)}}@keyframes step{to{transform:translateX(${-fw * 8}px)}}</style>
<defs><clipPath id="all"><rect width="${W}" height="${H}" rx="16"/></clipPath><linearGradient id="h" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${c.hill[0]}"/><stop offset="1" stop-color="${c.hill[1]}"/></linearGradient>
${[0, 1, 2, 3].map((i) => `<image id="t${i}" width="48" height="160" preserveAspectRatio="none" href="${webp(`tree-${look}-${i}`)}"/>`).join("")}</defs>
<g clip-path="url(#all)"><image x="${r((W - 846 * k) * 0.75)}" width="${r(846 * k)}" height="${r(215 * k)}" href="${webp(`valley-${look}`)}"/><path d="${hill(top - 16, 7)}" fill="${c.far}"/><path d="${hill(top - 8, 5)}" fill="url(#h)"/>
${rows.slice(0, 6).map((t) => t.join("")).join("\n")}
<g class="go"><svg y="${r(top + row * 5.5 - pip)}" width="${r(pw)}" height="${pip}" viewBox="0 0 ${fw} ${fh}"><image class="step" width="${fw * 8}" height="${fh}" href="${webp(`pip-${look}`)}"/></svg></g>
${rows.slice(6).map((t) => t.join("")).join("\n")}
<text x="${x0}" y="${small ? 40 : 46}" font-size="${title}" font-weight="620" letter-spacing="-.4">${label}</text>
${(small ? [`${active} trees, one per active day.`, "Taller means busier."] : [about]).map((t, i) => `<text x="${x0}" y="${(small ? 62 : 70) + i * note * 1.3}" font-size="${note}" font-weight="470">${t}</text>`).join("")}${months}</g></svg>`;
}

const weeks = await calendar();
mkdirSync(out, { recursive: true });
for (const look of ["day", "night"]) {
  writeFileSync(`${out}/forest-${look}.svg`, forest(weeks, look, { W: 846, H: 320, title: 22, note: 16, x0: 28, top: 200, row: 13, tall: 92, pip: 71 }));
  writeFileSync(`${out}/forest-phone-${look}.svg`, forest(weeks.slice(-26), look, { W: 400, H: 330, title: 20, note: 16, small: true, x0: 22, top: 208, row: 13, tall: 90, pip: 71 }));
}
console.log(`Planted ${weeks.flat().filter((d) => d.contributionCount).length} trees`);
