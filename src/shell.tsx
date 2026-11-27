import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SURFACES, THEMES } from "./data";
import { useStore } from "./store";
import { useTheme } from "./theme";
import type { SchemeMode, Surface, ThemeId } from "./types";

const SCHEMES: { id: SchemeMode; name: string }[] = [
  { id: "system", name: "系统" },
  { id: "light", name: "浅色" },
  { id: "dark", name: "深色" },
];

const SURFACE_PATHS = new Set(SURFACES.map((item) => item.path));
const PATH_SURFACES = new Map(SURFACES.map((item) => [item.path, item.id]));

export function Shell() {
  const { theme, schemeMode, scheme, surface, setTheme, setSchemeMode, setSurface } = useTheme();
  const { toasts, pushToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const schemeName = scheme === "dark" ? "深色" : "浅色";
  const themeName = THEMES.find((item) => item.id === theme)?.name ?? "青格";
  const surfaceName = SURFACES.find((item) => item.id === surface)?.name ?? "产品";
  const routeSurface = PATH_SURFACES.get(location.pathname);

  useEffect(() => {
    if (routeSurface && routeSurface !== surface) {
      setSurface(routeSurface);
    }
  }, [routeSurface, setSurface, surface]);

  useEffect(() => {
    setSettingsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !settingsRef.current?.contains(event.target)) {
        setSettingsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSettingsOpen(false);
      settingsTriggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [settingsOpen]);

  function chooseTheme(id: ThemeId, name: string) {
    if (id === theme) return;
    setTheme(id);
    pushToast(`已换成${name}，${schemeName}。`);
  }

  function chooseScheme(id: SchemeMode, name: string) {
    if (id === schemeMode) return;
    setSchemeMode(id);
    const themeName = THEMES.find((item) => item.id === theme)?.name ?? "青格";
    const detail = id === "system" ? `跟随系统（当前${schemeName}）` : name;
    pushToast(`已换成${themeName}，${detail}。`);
  }

  function chooseSurface(id: Surface, name: string, path: string) {
    if (id === surface) {
      if (SURFACE_PATHS.has(location.pathname) && location.pathname !== path) navigate(path);
      return;
    }
    setSurface(id);
    pushToast(`版面已换成${name}。主题没变。`);
    if (SURFACE_PATHS.has(location.pathname) || location.pathname === "/board") navigate(path);
  }

  return (
    <div className="app">
      <a className="skip" href="#main">
        跳到正文
      </a>
      <header className="mast">
        <div className="wrap mast-inner">
          <div className="brand">
            <NavLink to="/" end className="logo-link">
              <span className="brand-mark" aria-hidden="true" />
              <span className="brand-wordmark">
                <span className="logo">折角</span>
                <span className="logo-sub">界面实验室</span>
              </span>
            </NavLink>
            <p className="brand-note">个人 UI 基础 · 工单、对话与创作样张</p>
          </div>
          <nav className="nav" aria-label="页面">
            <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-link is-active" : "nav-link")}>
              样本册
            </NavLink>
            {SURFACES.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                className={({ isActive }) => (isActive ? "nav-link is-active" : "nav-link")}
              >
                {item.name}
              </NavLink>
            ))}
            <NavLink
              to="/gallery"
              className={({ isActive }) => (isActive ? "nav-link is-active" : "nav-link")}
            >
              组件
            </NavLink>
            <NavLink
              to="/patterns"
              className={({ isActive }) => (isActive ? "nav-link is-active" : "nav-link")}
            >
              产品样张
            </NavLink>
          </nav>
          <div
            className="settings"
            ref={settingsRef}
            data-open={settingsOpen}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (next instanceof Node && settingsRef.current?.contains(next)) return;
              setSettingsOpen(false);
            }}
          >
            <button
              ref={settingsTriggerRef}
              type="button"
              className="settings-trigger"
              aria-expanded={settingsOpen}
              aria-controls="appearance-settings"
              onClick={() => setSettingsOpen((open) => !open)}
            >
              <span className="settings-heading">外观</span>
              <span className="settings-current">
                {themeName} · {schemeName} · {surfaceName}
              </span>
              <span className="settings-chevron" aria-hidden="true" />
            </button>
            <div className="controls" id="appearance-settings">
              <div className="control-group">
                <span className="control-label">主题</span>
                <div className="seg" role="group" aria-label="主题">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="seg-btn"
                      aria-pressed={theme === item.id}
                      onClick={() => chooseTheme(item.id, item.name)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="control-group">
                <span className="control-label">版面</span>
                <div className="seg" role="group" aria-label="版面">
                  {SURFACES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="seg-btn"
                      aria-pressed={surface === item.id}
                      onClick={() => chooseSurface(item.id, item.name, item.path)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="control-group">
                <span className="control-label">明暗</span>
                <div className="seg" role="group" aria-label="明暗偏好">
                  {SCHEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="seg-btn"
                      aria-pressed={schemeMode === item.id}
                      onClick={() => chooseScheme(item.id, item.name)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main id="main" className="wrap page" tabIndex={-1}>
        <Outlet />
      </main>
      <div className="toasts" aria-live="polite" aria-relevant="additions">
        {toasts.map((item) => (
          <p key={item.id} className="toast" role="status">
            {item.text}
          </p>
        ))}
      </div>
    </div>
  );
}
