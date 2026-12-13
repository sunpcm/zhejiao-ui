import { useEffect } from "react";
import { Link } from "react-router-dom";
import { STATUS_LABEL, SURFACES, THEMES, TICKETS } from "../data";
import { useStore } from "../store";
import { useTheme } from "../theme";
import type { ThemeId } from "../types";
import "./home.css";

const featuredTicket = TICKETS.find((ticket) => ticket.id === "GD-1079") ?? TICKETS[0];
const featuredTitleLines = splitTitle(featuredTicket.title);
const starters = [
  { id: "basic", name: "基础界面", detail: "筛选校对清单，选中一项查看提示。" },
  { id: "chat", name: "移动对话", detail: "试发消息，看看长句在窄屏上怎么换行。" },
  { id: "studio", name: "海报工坊", detail: "调整创作参数，对照海报预览。" },
];

function splitTitle(title: string) {
  const characters = Array.from(title);
  if (characters.length < 7) return [title];

  const midpoint = Math.ceil(characters.length / 2);
  return [characters.slice(0, midpoint).join(""), characters.slice(midpoint).join("")];
}

export function HomePage() {
  const { theme, scheme, surface, setTheme } = useTheme();
  const { pushToast } = useStore();
  const schemeName = scheme === "dark" ? "深色" : "浅色";

  useEffect(() => {
    document.title = "折角界面样本 · 工单台";
  }, []);

  function applyTheme(id: ThemeId, name: string) {
    if (id === theme) return;
    setTheme(id);
    pushToast(`已换成${name}，当前为${schemeName}。`);
  }

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="home-kicker">折角界面样本</p>
          <h1 id="home-title">
            同一张工单，
            <span>三种界面。</span>
          </h1>
          <p className="home-intro">选定主题，内容与操作留在原处。</p>
          <p className="home-resources">
            <a href="#starters">新项目起步<span aria-hidden="true"> ↓</span></a>
            <a href="https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=4-2">Figma 设计稿<span aria-hidden="true"> ↗</span></a>
          </p>
          <div className="home-hero-actions">
            <Link className="home-primary-link" to="/product">
              进入工单台
              <span aria-hidden="true">↗</span>
            </Link>
            <a className="home-compare-link" href="#themes">
              比较主题
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="home-art">
          <div className="home-fold">
            <span className="home-fold-shadow" />
            <span className="home-fold-base" />
            <span className="home-fold-front" />
            <span className="home-fold-face home-fold-face-left" />
            <span className="home-fold-face home-fold-face-top" />
            <span className="home-fold-corner" />
            <span className="home-fold-crease" />
            <div className="home-cover">
              <div className="home-cover-meta">
                <span>{featuredTicket.id}</span>
                <span>{featuredTicket.priority}</span>
              </div>
              <span className="home-cover-rule" aria-hidden="true" />
              <p className="home-cover-title">
                {featuredTitleLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
              <div className="home-cover-foot">
                <span className="home-cover-status">{STATUS_LABEL[featuredTicket.status]}</span>
                <span className="home-cover-owner">
                  {featuredTicket.owner}
                  <span className="home-cover-updated">{featuredTicket.updated}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-starters" id="starters" tabIndex={-1} aria-labelledby="home-starters-title">
        <header className="home-section-head">
          <h2 id="home-starters-title">新项目起步</h2>
          <p>
            预览后，在本仓根目录运行一组命令。
            <br />
            目标目录需为空或尚未创建。
          </p>
        </header>
        <ul className="home-starter-list">
          {starters.map(({ id, name, detail }) => (
            <li key={id}>
              <a href={`/examples/vanilla/${id}/index.html`}>
                预览{name}<span aria-hidden="true"> ↗</span>
              </a>
              <p>{detail}</p>
              <pre>
                <code>{`npm run starter -- ../my-ui ${id} &&\ncd ../my-ui && npm start`}</code>
              </pre>
            </li>
          ))}
        </ul>
        <p className="home-starter-note">
          启动后打开 <code>http://127.0.0.1:4178/</code>，在项目的 <code>DESIGN.md</code> 里记录设计取舍。
        </p>
      </section>

      <section className="home-themes" id="themes" aria-labelledby="home-themes-title">
        <header className="home-section-head">
          <h2 id="home-themes-title">主题样张</h2>
          <p>固定浅色对照，选择后整页切换。</p>
        </header>

        <div className="home-specimen-grid">
          {THEMES.map((item) => (
            <article
              key={item.id}
              className="home-specimen"
              data-zj-theme={item.id}
              data-zj-scheme="light"
              data-surface={surface}
              data-current={theme === item.id ? "true" : "false"}
              aria-label={`${item.name}主题样张`}
            >
              <header className="home-specimen-head">
                <div className="home-specimen-identity">
                  <h3>{item.name}</h3>
                  <p>{item.words}</p>
                </div>
                {theme === item.id ? <span className="home-selected">当前</span> : null}
              </header>

              <div className="home-ticket">
                <div className="home-ticket-meta">
                  <span>{featuredTicket.id}</span>
                  <span className="home-ticket-priority">{featuredTicket.priority}</span>
                </div>
                <h4>{featuredTicket.title}</h4>
                <p>{featuredTicket.summary}</p>
                <div className="home-ticket-foot">
                  <span>{STATUS_LABEL[featuredTicket.status]}</span>
                  <span>
                    {featuredTicket.owner} · {featuredTicket.updated}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="home-specimen-action"
                aria-pressed={theme === item.id}
                onClick={() => applyTheme(item.id, item.name)}
              >
                {theme === item.id ? "当前主题" : `换成${item.name}`}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="home-surfaces" aria-labelledby="home-surfaces-title">
        <header className="home-section-head">
          <h2 id="home-surfaces-title">版面目录</h2>
          <p>颜色与字体随主题，信息节奏随版面。</p>
        </header>

        <nav className="home-surface-list" aria-label="版面入口">
          {SURFACES.map((item) => (
            <Link key={item.id} className="home-surface-link" to={item.path}>
              <span className="home-surface-name">{item.name}</span>
              <span className="home-surface-line">{item.line}</span>
              <span className="home-surface-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
