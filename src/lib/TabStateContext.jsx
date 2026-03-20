import { createContext, useContext, useRef } from "react";

/**
 * TabStateContext – bewahrt Tab-Auswahl UND Scroll-Position pro Seite.
 *
 * Usage:
 *   const { getTab, setTab, getScroll, setScroll } = useTabState();
 *   const [activeTab, setActiveTab] = useState(() => getTab("Characters") ?? "collection");
 *
 *   // Tab wechseln:
 *   setTab("Characters", newTab); setActiveTab(newTab);
 *
 *   // Scroll speichern (auf dem scrollbaren Container):
 *   <div onScroll={e => setScroll("Home", e.currentTarget.scrollTop)} ...>
 *
 *   // Scroll wiederherstellen (nach mount):
 *   useEffect(() => { containerRef.current.scrollTop = getScroll("Home"); }, []);
 */
const TabStateContext = createContext(null);

export function TabStateProvider({ children }) {
  const tabsRef = useRef({});
  const scrollsRef = useRef({});

  const getTab = (pageKey) => tabsRef.current[pageKey] ?? null;
  const setTab = (pageKey, tab) => { tabsRef.current[pageKey] = tab; };

  const getScroll = (pageKey) => scrollsRef.current[pageKey] ?? 0;
  const setScroll = (pageKey, pos) => { scrollsRef.current[pageKey] = pos; };

  return (
    <TabStateContext.Provider value={{ getTab, setTab, getScroll, setScroll }}>
      {children}
    </TabStateContext.Provider>
  );
}

export function useTabState() {
  return useContext(TabStateContext);
}