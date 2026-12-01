import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ACTION_LABEL, PRIORITIES, STATUS_LABEL, STATUS_ORDER } from "../data";
import { useStore } from "../store";
import { Dialog, Tag } from "../ui";
import type { Priority, Status, Ticket } from "../types";
import "./board.css";

const COMPACT_DETAIL_QUERY = "(max-width: 1099px)";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function revealAndFocus(element: HTMLElement) {
  element.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  element.focus({ preventScroll: true });
}

function nextStatus(status: Status): Status | null {
  const index = STATUS_ORDER.indexOf(status);
  if (index < 0 || index >= STATUS_ORDER.length - 1) return null;
  return STATUS_ORDER[index + 1];
}

function prevStatus(status: Status): Status | null {
  const index = STATUS_ORDER.indexOf(status);
  if (index <= 0) return null;
  return STATUS_ORDER[index - 1];
}

export function BoardPage() {
  const {
    filtered,
    selectedId,
    query,
    priority,
    select,
    setQuery,
    setPriority,
    clearFilters,
    setStatus,
    pushToast,
  } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [isCompactDetail, setIsCompactDetail] = useState(() =>
    window.matchMedia(COMPACT_DETAIL_QUERY).matches,
  );
  const [compactDetailOpen, setCompactDetailOpen] = useState(false);
  const searchId = useId();
  const priorityId = useId();
  const detailTitleId = useId();
  const emptyTitleId = useId();
  const detailRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const ticketRefs = useRef(new Map<string, HTMLButtonElement>());
  const selected = filtered.find((ticket) => ticket.id === selectedId) ?? null;
  const searchTerm = query.trim();
  const hasFilters = searchTerm !== "" || priority !== "全部";
  const noResults = hasFilters && filtered.length === 0;

  useEffect(() => {
    document.title = "产品 · 工单台";
  }, []);

  useEffect(() => {
    const compact = window.matchMedia(COMPACT_DETAIL_QUERY);
    const syncViewport = () => {
      setIsCompactDetail(compact.matches);
      if (!compact.matches) setCompactDetailOpen(false);
    };
    compact.addEventListener("change", syncViewport);
    return () => compact.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (!compactDetailOpen) return;
    const frame = window.requestAnimationFrame(() => {
      if (detailRef.current) revealAndFocus(detailRef.current);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [compactDetailOpen, selectedId]);

  function move(ticket: Ticket, status: Status) {
    const changed = setStatus(ticket.id, status);
    if (!changed) return;
    pushToast(`已把 ${ticket.id} 改为${STATUS_LABEL[status]}。`);
  }

  function requestAdvance(ticket: Ticket) {
    if (ticket.status === "review") {
      setConfirming(true);
      return;
    }
    const status = nextStatus(ticket.status);
    if (status) move(ticket, status);
  }

  function openDetail(ticket: Ticket) {
    select(ticket.id);
    if (!isCompactDetail) return;
    if (compactDetailOpen && selectedId === ticket.id && detailRef.current) {
      revealAndFocus(detailRef.current);
    }
    setCompactDetailOpen(true);
  }

  function returnToBoard() {
    const ticketId = selectedId;
    setCompactDetailOpen(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const trigger = ticketId ? ticketRefs.current.get(ticketId) : null;
        if (trigger) {
          revealAndFocus(trigger);
          return;
        }
        if (searchRef.current) revealAndFocus(searchRef.current);
      });
    });
  }

  function onDetailKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isCompactDetail || !compactDetailOpen || event.key !== "Escape" || confirming) return;
    event.preventDefault();
    returnToBoard();
  }

  function clearBoardFilters() {
    clearFilters();
    searchRef.current?.focus();
  }

  return (
    <>
      <div
        className={`board-page${compactDetailOpen && !noResults ? " is-compact-detail" : ""}${noResults ? " has-no-results" : ""}`}
      >
        <header className="page-head board-head">
          <h1>工单台</h1>
          <p className="lede">按状态推进；点开工单查看记录并处理。</p>
        </header>

        <div className="filters board-filters" role="search" aria-label="筛选工单">
          <div className="field board-search-field">
            <label htmlFor={searchId}>搜索</label>
            <input
              ref={searchRef}
              id={searchId}
              value={query}
              placeholder="编号、标题、位置或受理人"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="field board-priority-field">
            <label htmlFor={priorityId}>优先级</label>
            <select
              id={priorityId}
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority | "全部")}
            >
              <option value="全部">全部</option>
              {PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          {!noResults && (
            <button
              type="button"
              className="btn btn-quiet board-filter-clear"
              disabled={!query && priority === "全部"}
              onClick={clearBoardFilters}
            >
              清除筛选
            </button>
          )}
          <p className="count board-filter-count" aria-live="polite" aria-atomic="true">
            当前 <span className="num">{filtered.length}</span> 条
          </p>
        </div>

        <div className="work board-work">
          <div className="board">
            {noResults ? (
              <section className="board-empty" aria-labelledby={emptyTitleId}>
                <h2 id={emptyTitleId}>没有符合条件的工单</h2>
                <p>
                  {searchTerm
                    ? `未找到与「${searchTerm}」匹配${priority !== "全部" ? `且优先级为「${priority}」` : ""}的记录。`
                    : `未找到优先级为「${priority}」的工单。`}
                </p>
                <button type="button" className="btn btn-primary" onClick={clearBoardFilters}>
                  清除筛选
                </button>
              </section>
            ) : STATUS_ORDER.map((status) => {
              const items = filtered.filter((ticket) => ticket.status === status);
              return (
                <section
                  key={status}
                  className={items.length === 0 ? "column is-empty" : "column"}
                  aria-labelledby={`col-${status}`}
                >
                  <h2 id={`col-${status}`}>
                    <span>{STATUS_LABEL[status]}</span>
                    <span className="num" aria-label={`${items.length} 条`}>
                      {items.length}
                    </span>
                  </h2>
                  {items.length === 0 ? (
                    <p className="empty">暂无工单</p>
                  ) : (
                    <div className="column-list">
                      {items.map((ticket) => (
                        <button
                          key={ticket.id}
                          ref={(node) => {
                            if (node) ticketRefs.current.set(ticket.id, node);
                            else ticketRefs.current.delete(ticket.id);
                          }}
                          type="button"
                          className={ticket.id === selectedId ? "ticket is-selected" : "ticket"}
                          data-ticket-id={ticket.id}
                          aria-pressed={ticket.id === selectedId}
                          aria-controls={
                            isCompactDetail && !compactDetailOpen
                              ? undefined
                              : `${detailTitleId}-detail`
                          }
                          onClick={() => openDetail(ticket)}
                        >
                          <span className="ticket-topline">
                            <span className="ticket-id num">{ticket.id}</span>
                            <Tag priority={ticket.priority}>{ticket.priority}</Tag>
                          </span>
                          <span className="ticket-title">{ticket.title}</span>
                          <span className="ticket-meta">
                            <span>
                              <span className="vh">负责人 </span>
                              {ticket.owner}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{ticket.place}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {!noResults && (!isCompactDetail || compactDetailOpen) ? (
            <aside
              ref={detailRef}
              id={`${detailTitleId}-detail`}
              className="detail board-detail"
              aria-live="polite"
              aria-labelledby={detailTitleId}
              tabIndex={-1}
              onKeyDown={onDetailKeyDown}
            >
              <button
                type="button"
                className="btn btn-quiet detail-back"
                onClick={returnToBoard}
              >
                <span aria-hidden="true">←</span> 返回工单列表
              </button>
              {selected ? (
                <>
                  <div className="detail-heading">
                    <div className="detail-status-line">
                      <span className="detail-kicker num">{selected.id}</span>
                      <Tag status={selected.status}>{STATUS_LABEL[selected.status]}</Tag>
                    </div>
                    <h2 id={detailTitleId}>{selected.title}</h2>
                    <p className="detail-summary">{selected.summary}</p>
                  </div>
                  <dl className="meta detail-meta">
                    <div>
                      <dt>位置</dt>
                      <dd>{selected.place}</dd>
                    </div>
                    <div>
                      <dt>负责人</dt>
                      <dd>{selected.owner}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>
                        <Tag priority={selected.priority}>{selected.priority}</Tag>
                      </dd>
                    </div>
                    <div>
                      <dt>更新</dt>
                      <dd>{selected.updated}</dd>
                    </div>
                  </dl>
                  {selected.status === "done" ? (
                    <p className="section-note">这条已经关闭，记录仍留在台账里。</p>
                  ) : null}
                  <div className="detail-actions">
                    <p className="detail-action-label">下一步</p>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={selected.status === "done"}
                        onClick={() => requestAdvance(selected)}
                      >
                        {ACTION_LABEL[selected.status]}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={selected.status === "todo"}
                        onClick={() => {
                          const status = prevStatus(selected.status);
                          if (status) move(selected, status);
                        }}
                      >
                        退回
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="detail-empty">
                  <h2 id={detailTitleId}>处理记录</h2>
                  <p className="section-note">
                    {selectedId && hasFilters
                      ? "这条工单被当前筛选隐藏了。可以先清除筛选，再继续处理。"
                      : "从看板选择一条工单。"}
                  </p>
                  {selectedId && hasFilters ? (
                    <button type="button" className="btn btn-secondary" onClick={clearBoardFilters}>
                      清除筛选
                    </button>
                  ) : null}
                </div>
              )}
            </aside>
          ) : null}
        </div>
      </div>

      <Dialog
        open={confirming && selected?.status === "review"}
        title="确认结案？"
        closeLabel="再看看"
        primaryLabel="确认结案"
        onClose={() => setConfirming(false)}
        onPrimary={() => {
          if (!selected) return;
          move(selected, "done");
          setConfirming(false);
        }}
      >
        <p>
          要把 <span className="num">{selected?.id}</span> {selected?.title} 标成已关闭吗？记录还留在台账里，只是不再当作未完成。
        </p>
      </Dialog>
    </>
  );
}
