import { createContext, useContext, useRef } from "react";

/**
 * TabStateContext – persists tab selection, scroll position, and nav history per tab.
 *
 * Usage:
 *   const { getTab, setTab, getScroll, setScroll, getHistory, pushHistory, popHistory } = useTabState();
 *
 *   // Persist tab:
 *   const [activeTab, setActiveTab] = useState(() => getTab("Characters") ?? "collection");
 *   setTab("Characters", newTab); setActiveTab(newTab);
 *
 *   // Persist scroll:
 *   <div onScroll={e => setScroll("Home", e.currentTarget.scrollTop)} ...>
 *   useEffect(() => { containerRef.current.scrollTop = getScroll("Home"); }, []);
 *
 *   // Nav history per tab:
 *   pushHistory("Coach", "/Coach/detail/123");
 *   popHistory("Coach"); // returns previous path or null
 */
const TabStateContext = createContext(null);

export function TabStateProvider({ children }) {
  const tabsRef = useRef({});
  const scrollsRef = useRef({});
  // history stacks: { [tabKey]: string[] }
  const historyRef = useRef({});

  const getTab = (pageKey) => tabsRef.current[pageKey] ?? null;
  const setTab = (pageKey, tab) => { tabsRef.current[pageKey] = tab; };

  const getScroll = (pageKey) => scrollsRef.current[pageKey] ?? 0;
  const setScroll = (pageKey, pos) => { scrollsRef.current[pageKey] = pos; };

  const getHistory = (tabKey) => historyRef.current[tabKey] ?? [];
  const pushHistory = (tabKey, path) => {
    const stack = historyRef.current[tabKey] ?? [];
    // Avoid duplicate consecutive entries
    if (stack[stack.length - 1] !== path) {
      historyRef.current[tabKey] = [...stack, path];
    }
  };
  const popHistory = (tabKey) => {
    const stack = historyRef.current[tabKey] ?? [];
    if (stack.length <= 1) return null;
    const next = [...stack];
    next.pop();
    historyRef.current[tabKey] = next;
    return next[next.length - 1];
  };
  const clearHistory = (tabKey) => { historyRef.current[tabKey] = []; };

  return (
    <TabStateContext.Provider value={{ getTab, setTab, getScroll, setScroll, getHistory, pushHistory, popHistory, clearHistory }}>
      {children}
    </TabStateContext.Provider>
  );
}

export function useTabState() {
  return useContext(TabStateContext);
}