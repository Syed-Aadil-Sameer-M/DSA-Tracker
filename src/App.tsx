import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, BookOpen, Check, ChevronDown, Code2, Database, ExternalLink, Flame, Layers, LayoutDashboard, Lightbulb, ListChecks, Search, Sparkles, Target, X } from 'lucide-react'
import roadmapData from './roadmap.json'
import extraData from './extraProblems.json'

type Question = { id: number; num: number; t: string; url: string; d: 'E' | 'M' | 'H' }
type Day = { ph: number; day: number; title: string; pattern: string; topics: string; qs: Question[] }
type Phase = { id: number; label: string; name: string; days: string; color: string }
type ExtraDsaProblem = { id: number; platform: string; platformId: string; title: string; difficulty: 'Easy' | 'Medium' | 'Hard'; pattern: string; company: string; url: string }
type SqlProblem = { id: number; platform: string; platformId: string; title: string; difficulty: 'Easy' | 'Medium' | 'Hard' | 'Easy–Medium'; topic: string; company: string; url: string }

const { phases, roadmap } = roadmapData as { phases: Phase[]; roadmap: Day[] }
const { extraDsa, sql } = extraData as { extraDsa: ExtraDsaProblem[]; sql: SqlProblem[] }
const TOTAL_ROADMAP = 210
const TOTAL_EXTRA_DSA = extraDsa.length
const TOTAL_SQL = sql.length
const TOTAL_ALL = TOTAL_ROADMAP + TOTAL_EXTRA_DSA + TOTAL_SQL

type Page = 'Today' | 'Roadmap' | 'Extra DSA' | 'SQL' | 'Patterns' | 'Progress'

const patternNotes: Record<string, { clue: string; method: string[]; tip: string }> = {
  'Two Pointers': { clue: 'Sorted pairs, palindromes, or two values moving through a sequence.', method: ['Sort first when input order is irrelevant.', 'Start at both ends; move the side that cannot improve the answer.', 'For 3Sum, fix one value and skip duplicates after sorting.'], tip: 'State the pointer invariant aloud: what is now ruled out, and why?' },
  'Sliding Window': { clue: 'A contiguous subarray or substring with a length or validity condition.', method: ['Track the current window with left and right indices.', 'Expand right to include new input; update counts or sum.', 'When invalid, shrink left until valid again; record the best window.'], tip: 'For “at most K”, maintain a count of distinct items and shrink while it exceeds K.' },
  'Prefix Sum': { clue: 'Range sums, subarray totals, or count of segments meeting a target.', method: ['Build a running prefix before processing each position.', 'For target K, look for an earlier prefix equal to current − K.', 'Store prefix frequencies when multiple ranges can share a sum.'], tip: 'Insert prefix 0 with frequency 1 so a valid range can begin at index 0.' },
  'Binary Search': { clue: 'Sorted input, a monotone condition, or “minimize the maximum”.', method: ['Choose a search space and define a monotone yes/no predicate.', 'Use mid = low + floor((high − low) / 2).', 'Keep the feasible half; carefully choose lower- or upper-bound updates.'], tip: 'If optimizing a value, ask whether “can we do it with X?” is monotone.' },
  'Backtracking': { clue: 'Enumerate combinations, permutations, paths, or assignments.', method: ['Define the decision at each depth and the stopping condition.', 'Choose → recurse → undo the choice.', 'Prune branches that cannot produce a valid answer.'], tip: 'Sort first when duplicate values make duplicate branches possible.' },
  'Dynamic Programming': { clue: 'Overlapping subproblems and choices whose best answer depends on smaller states.', method: ['Name the state in one sentence (e.g., best answer using first i items).', 'Write the recurrence and base cases before coding.', 'Use memoization first; convert to tabulation and compress space if useful.'], tip: 'For each transition, list the previous states it reads and prove none are missing.' },
  'Graph BFS / DFS': { clue: 'Reachability, connected components, grid traversal, or shortest unweighted paths.', method: ['Represent neighbors explicitly or generate them from the state.', 'Mark visited when enqueuing/pushing to avoid duplicate work.', 'Use BFS for shortest unweighted distance; DFS for exploration and components.'], tip: 'For multi-source BFS, enqueue every starting node before the first layer.' },
  'Heap / Priority Queue': { clue: 'Repeatedly need the smallest/largest item, top K, or merge sorted streams.', method: ['Choose a min-heap or max-heap from the next item you need.', 'Keep only K items when the rest are irrelevant.', 'For K-way merge, store value plus source/index to advance.'], tip: 'A size-K min-heap keeps the K largest values; its root is the current answer.' },
  'Greedy': { clue: 'A locally optimal choice may lead to a globally optimal schedule or range.', method: ['Sort by the property that exposes the next safe choice.', 'State why choosing this item cannot make an optimal solution worse.', 'Test a counterexample before committing to the greedy rule.'], tip: 'If you cannot explain the exchange argument, look for DP or a counterexample.' },
  'Monotonic Stack': { clue: 'Next greater/smaller element, nearest boundary, or contribution of each value.', method: ['Choose increasing or decreasing order based on the boundary sought.', 'Pop while the new value resolves the stack top.', 'Each index enters and leaves once, giving O(n) time.'], tip: 'Decide whether equal values should pop; duplicates often hinge on strict vs non-strict.' },
  'Tree DFS': { clue: 'A tree answer can be built from child answers or a root-to-leaf path.', method: ['Define what each recursive call returns to its parent.', 'Handle the null node base case first.', 'Combine child results once, and keep global answers separate when needed.'], tip: 'Avoid recomputing subtree values; return height/aggregate from the same traversal.' },
  'Tree BFS': { clue: 'Level order, nearest depth, or values grouped by tree layer.', method: ['Use a queue and process exactly the queue size at the start of a level.', 'Capture the level index before enqueuing children.', 'Use a deque or direction flag for alternating output.'], tip: 'Do not use a growing queue length as the current level boundary.' },
  'Union-Find (DSU)': { clue: 'Dynamic connectivity, merging groups, or detecting a cycle in an undirected graph.', method: ['Initialize each node as its own set.', 'Use find with path compression and union by rank/size.', 'A failed union means the edge joined already-connected nodes.'], tip: 'For a forest of n nodes, a connected tree has exactly n − 1 edges.' },
  'Topological Sort': { clue: 'Prerequisites or dependency order in a directed acyclic graph.', method: ['Build adjacency lists and indegrees.', 'Queue all zero-indegree nodes (Kahn’s algorithm).', 'If fewer than V nodes are emitted, a directed cycle exists.'], tip: 'DFS coloring is an alternative; a back-edge to an active node reveals a cycle.' },
  'Dijkstra': { clue: 'Shortest path on a graph with non-negative edge weights.', method: ['Initialize distances to infinity and push the source at 0.', 'Pop the smallest tentative distance and relax outgoing edges.', 'Skip stale heap entries whose distance is no longer current.'], tip: 'Negative edges invalidate Dijkstra; consider Bellman–Ford instead.' },
  'KMP Algorithm': { clue: 'Find a pattern in text without restarting after a mismatch.', method: ['Build the LPS/prefix table for the pattern.', 'On a mismatch, fall back using LPS instead of moving text backward.', 'Continue in O(n + m) time.'], tip: 'LPS[i] is the longest proper prefix of pattern[0..i] that is also a suffix.' },
  'Rolling Hash': { clue: 'Compare many substrings or detect repeated sequences efficiently.', method: ['Encode a window into a polynomial hash.', 'Slide by removing the outgoing value and adding the incoming value.', 'Verify hash matches when collisions would affect correctness.'], tip: 'Use two moduli or verify matched candidates when collision risk matters.' },
  'HashMap / HashSet': { clue: 'Fast membership, frequency counting, grouping, or complement lookup.', method: ['Choose a canonical key (value, frequency signature, or normalized form).', 'Track what has been seen while scanning once.', 'Use counts when duplicates matter; use a set for membership only.'], tip: 'Ask whether the answer can be found by complement lookup in one pass.' },
  'Linked List': { clue: 'Rewiring nodes, cycle checks, or finding a position relative to the end.', method: ['Use a dummy head when deleting or inserting near the front.', 'Keep the next pointer before changing links.', 'Use fast/slow pointers for middle, cycle, and nth-from-end patterns.'], tip: 'Draw 3 nodes and trace pointer changes before writing the loop.' },
  'Stack': { clue: 'Nested structure, last-in-first-out parsing, or undoing recent choices.', method: ['Push unresolved items or opening delimiters.', 'Pop when the current token resolves the most recent state.', 'Check the stack is empty at the end for balanced input.'], tip: 'For expression evaluation, define operand order before popping.' },
  'Trie': { clue: 'Many words share prefixes, or queries ask for prefix/suffix matches.', method: ['Store one node per prefix character with child links.', 'Mark complete words separately from prefixes.', 'Walk the query once; stop at the first missing edge.'], tip: 'A trie trades memory for O(length) prefix operations.' },
  'Segment Tree': { clue: 'Many range queries with point updates, or aggregate over intervals.', method: ['Choose an associative operation (sum, min, max).', 'Store each node’s aggregate for its interval.', 'Update one root-to-leaf path; query only overlapping segments.'], tip: 'For static range sums, prefix sums are simpler; use a tree when updates exist.' },
  'Fenwick Tree / BIT': { clue: 'Dynamic prefix sums or frequency counts with point updates.', method: ['Use 1-indexed positions.', 'Update by i += i & -i; query prefix by i -= i & -i.', 'Combine prefix queries to answer a range.'], tip: 'Coordinate-compress values when keys are large but order is all that matters.' },
  'Intervals': { clue: 'Overlapping ranges, schedules, or merging endpoint spans.', method: ['Sort by start time.', 'Track the current merged interval.', 'Merge when next.start ≤ current.end; otherwise emit and start a new one.'], tip: 'Write down whether endpoints are inclusive; touching intervals may or may not merge.' },
  'Bit Manipulation': { clue: 'Compact state, parity, subsets, or arithmetic without extra storage.', method: ['Write a small binary example to expose the bit identity.', 'Use AND to test, XOR to toggle/cancel, and shifts to move bits.', 'Mask off unwanted bits explicitly.'], tip: 'XOR is associative and a ^ a = 0, so paired values cancel.' },
  'Fast & Slow Pointers': { clue: 'Cycle detection, middle nodes, or a position measured from the end.', method: ['Start both pointers together; advance one by one step and the other by two.', 'Compare pointers to detect a cycle or use their meeting point as a clue.', 'For nth-from-end, keep a fixed n-node gap between two pointers.'], tip: 'Check empty, one-node, and two-node lists before advancing the fast pointer.' },
  'String': { clue: 'Character transformations, matching, parsing, or repeated substrings.', method: ['Clarify case, whitespace, Unicode, and whether order matters.', 'Use a frequency table for counts or two indices for a scan.', 'Track only the smallest state needed for the requested output.'], tip: 'Do not assume lowercase ASCII unless the input constraints guarantee it.' },
  'Binary Search on Answer': { clue: 'Find the smallest or largest feasible capacity, time, speed, or threshold.', method: ['Define a yes/no feasibility check for a candidate answer.', 'Prove the check is monotone, then binary search the answer range.', 'Keep the check linear or better so the total remains efficient.'], tip: 'Test the lower and upper bounds; off-by-one errors often hide in the feasibility predicate.' },
  'BST': { clue: 'Search, validate, or select values using the binary-search-tree ordering rule.', method: ['Use left < node < right as a strict range invariant.', 'Pass valid lower and upper bounds through recursive validation.', 'Use inorder traversal for sorted order and kth-smallest selection.'], tip: 'A node must satisfy every ancestor bound, not only its parent comparison.' },
  'Queue / Deque': { clue: 'Process items in arrival order, maintain a moving frontier, or keep window extremes.', method: ['Use a queue for FIFO traversal and level-by-level work.', 'Use a deque when adding/removing at both ends is required.', 'For a sliding maximum, remove expired indices and dominated values.'], tip: 'Store indices when items expire by position; values alone cannot identify the boundary.' },
  '1D Dynamic Programming': { clue: 'The best answer at position i depends on a small number of earlier positions.', method: ['Define dp[i] in terms of a prefix or choice ending at i.', 'Write base cases and recurrence before filling the table.', 'Check whether transitions read i−1, i−2, or a larger prior range.'], tip: 'Try a few tiny inputs by hand to confirm the recurrence direction.' },
  '2D Dynamic Programming': { clue: 'Two indices, strings, grids, or capacities define the changing subproblem.', method: ['Define exactly what dp[i][j] represents.', 'Choose a fill order that computes dependencies first.', 'Use rolling rows only after the recurrence is correct.'], tip: 'For string DP, draw a small table and label what each axis means.' },
  'Interval DP': { clue: 'The answer for a range depends on splitting it into smaller ranges.', method: ['Define dp[left][right] for one interval.', 'Increase interval length so shorter subranges are already solved.', 'Try every split point and combine the two subinterval results.'], tip: 'Write down whether the recurrence includes the endpoints; it prevents range-bound mistakes.' },
  'Graph BFS': { clue: 'Shortest path in an unweighted graph or minimum number of transitions.', method: ['Initialize a queue with the starting node and distance zero.', 'Mark each neighbor visited when enqueuing it.', 'Process breadth-first so the first visit gives the shortest distance.'], tip: 'For many starting nodes, enqueue them all at distance zero for multi-source BFS.' },
  'Bellman-Ford / Floyd-Warshall': { clue: 'Shortest paths with negative edges or shortest distances between every pair.', method: ['Use Bellman–Ford to relax all edges up to V−1 times.', 'A further possible relaxation indicates a reachable negative cycle.', 'Use Floyd–Warshall to try each vertex as an intermediate for all pairs.'], tip: 'Dijkstra is not valid with negative edge weights; choose by the graph constraints.' },
  "Tarjan's / Euler Path": { clue: 'Find bridges/components with low-link values, or traverse every edge exactly once.', method: ['For Tarjan, track discovery time and the earliest reachable ancestor.', 'For bridges, compare a child low-link value with its parent discovery time.', 'For Euler paths, verify degree conditions and connectivity of non-isolated nodes.'], tip: 'In undirected DFS, skip the parent edge by edge ID, not just by neighbor vertex.' },
  'System Design': { clue: 'A broad product prompt asks for scale, reliability, storage, and API choices.', method: ['Clarify functional requirements and traffic/latency constraints.', 'Sketch APIs and data models, then estimate load and storage.', 'Draw the core components and discuss bottlenecks, failures, and tradeoffs.'], tip: 'State assumptions explicitly; optimize only after identifying the likely bottleneck.' },
  'Mock Interview': { clue: 'Practice communicating a complete solution under interview constraints.', method: ['Restate the problem and confirm edge cases and constraints.', 'Offer a simple baseline, then improve it with a named pattern.', 'Explain correctness, complexity, and test cases before coding.'], tip: 'Think aloud in short checkpoints and ask for feedback before a large rewrite.' },
}
const fallbackNote = { clue: 'Recognize the state and structure first, then choose a technique that reduces repeated work.', method: ['Write a brute-force baseline to expose repeated work.', 'Identify the invariant or state that can be reused.', 'Compare time and space complexity before optimizing.'], tip: 'Walk through the smallest non-trivial input before coding.' }

function getPatternNote(pattern: string) {
  if (patternNotes[pattern]) return patternNotes[pattern]
  const lower = pattern.toLowerCase()
  if (lower.includes('union find')) return patternNotes['Union-Find (DSU)']
  if (lower.includes('hashing')) return patternNotes['HashMap / HashSet']
  if (lower.includes('heap')) return patternNotes['Heap / Priority Queue']
  if (lower.includes('stack')) return patternNotes['Stack']
  if (lower.includes('dfs')) return patternNotes['Graph BFS / DFS']
  if (lower.includes('bfs')) return patternNotes['Graph BFS']
  if (lower.includes('dp') || lower.includes('dynamic programming')) return patternNotes['Dynamic Programming']
  const match = Object.keys(patternNotes).find((key) => lower.includes(key.toLowerCase()))
  return match ? patternNotes[match] : fallbackNote
}

const pages: { name: Page; icon: typeof LayoutDashboard; count?: number }[] = [
  { name: 'Today', icon: LayoutDashboard },
  { name: 'Roadmap', icon: ListChecks, count: TOTAL_ROADMAP },
  { name: 'Extra DSA', icon: Layers, count: TOTAL_EXTRA_DSA },
  { name: 'SQL', icon: Database, count: TOTAL_SQL },
  { name: 'Patterns', icon: BookOpen },
  { name: 'Progress', icon: Target },
]
const storageKey = 'pattern-path-progress-v1'

export default function App() {
  const [page, setPage] = useState<Page>('Today')
  const [done, setDone] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<number, boolean> } catch { return {} }
  })
  const [search, setSearch] = useState('')
  const [phase, setPhase] = useState(0)
  const [extraDifficulty, setExtraDifficulty] = useState<string>('All')
  const [extraPattern, setExtraPattern] = useState<string>('All')
  const [sqlPlatform, setSqlPlatform] = useState<string>('All')
  const [sqlDifficulty, setSqlDifficulty] = useState<string>('All')
  const [sqlCompany, setSqlCompany] = useState<string>('All')
  const [openDays, setOpenDays] = useState<number[]>([1])
  const [openQuestion, setOpenQuestion] = useState<number | null>(null)

  const roadmapDone = useMemo(() => roadmap.flatMap((d) => d.qs).filter((q) => done[q.id]).length, [done])
  const extraDsaDone = useMemo(() => extraDsa.filter((q) => done[q.id]).length, [done])
  const sqlDone = useMemo(() => sql.filter((q) => done[q.id]).length, [done])
  const totalDone = roadmapDone + extraDsaDone + sqlDone
  const progress = Math.round(roadmapDone / TOTAL_ROADMAP * 100)
  const overallProgress = Math.round(totalDone / TOTAL_ALL * 100)

  const today = roadmap.find((day) => day.qs.some((question) => !done[question.id])) || roadmap[roadmap.length - 1]
  const questionDay = useMemo(() => new Map(roadmap.flatMap((day) => day.qs.map((question) => [question.id, day] as const))), [])

  const extraPatterns = useMemo(() => Array.from(new Set(extraDsa.map((q) => q.pattern))).sort(), [])
  const sqlPlatforms = useMemo(() => Array.from(new Set(sql.map((q) => q.platform))), [])
  const sqlCompanies = useMemo(() => {
    const excluded = new Set(['LeetCode database practice', 'General assessment practice'])
    return Array.from(new Set(sql.map((q) => q.company).filter((c) => !excluded.has(c)))).sort()
  }, [])

  function toggleDone(id: number) {
    setDone((current) => {
      const next = { ...current, [id]: !current[id] }
      if (!next[id]) delete next[id]
      localStorage.setItem(storageKey, JSON.stringify(next))
      return next
    })
  }
  function navigate(nextPage: Page) {
    setPage(nextPage)
    setSearch('')
    setOpenQuestion(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function toggleDay(day: number) { setOpenDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day]) }

  const visibleDays = roadmap.filter((day) => (!phase || day.ph === phase) && (!search || `${day.title} ${day.pattern} ${day.topics} ${day.qs.map((q) => `${q.t} ${q.num}`).join(' ')}`.toLowerCase().includes(search.toLowerCase())))
  const filteredQuestions = search ? visibleDays.flatMap((day) => {
    const query = search.toLowerCase()
    const dayMatches = `${day.title} ${day.pattern} ${day.topics}`.toLowerCase().includes(query)
    return day.qs.filter((question) => dayMatches || `${question.t} ${question.num}`.toLowerCase().includes(query)).map((question) => ({ question, day }))
  }) : []

  const filteredExtraDsa = useMemo(() => {
    const q = search.trim().toLowerCase()
    return extraDsa.filter((item) => {
      if (extraDifficulty !== 'All' && item.difficulty !== extraDifficulty) return false
      if (extraPattern !== 'All' && item.pattern !== extraPattern) return false
      if (!q) return true
      return `${item.title} ${item.platformId} ${item.pattern} ${item.company}`.toLowerCase().includes(q)
    })
  }, [search, extraDifficulty, extraPattern])

  const filteredSql = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sql.filter((item) => {
      if (sqlPlatform !== 'All' && item.platform !== sqlPlatform) return false
      if (sqlDifficulty !== 'All' && item.difficulty !== sqlDifficulty) return false
      if (sqlCompany !== 'All' && item.company !== sqlCompany) return false
      if (!q) return true
      return `${item.title} ${item.platformId} ${item.platform} ${item.topic} ${item.company}`.toLowerCase().includes(q)
    })
  }, [search, sqlPlatform, sqlDifficulty, sqlCompany])

  const sectionTitle =
    page === 'Today' ? 'Your next practice session'
    : page === 'Roadmap' ? 'The 70-day roadmap'
    : page === 'Extra DSA' ? 'Extra 100 DSA problems'
    : page === 'SQL' ? 'SQL interview & practice bank'
    : page === 'Patterns' ? 'A field guide to patterns'
    : 'Your progress, at a glance'

  return <div className="app-shell">
    <aside className="sidebar" aria-label="Main navigation">
      <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); navigate('Today') }} aria-label="Pattern Path home"><span className="brand-mark"><Code2 size={20} /></span><span>pattern<span className="brand-light">path</span><small>DSA &amp; SQL STUDIO</small></span></a>
      <p className="nav-caption">WORKSPACE</p>
      <nav className="side-nav">{pages.map(({ name, icon: Icon, count }) => <button key={name} className={`nav-link ${page === name ? 'active' : ''}`} onClick={() => navigate(name)} aria-current={page === name ? 'page' : undefined}><Icon size={18} /><span>{name}</span>{count !== undefined && <span className="nav-count">{count}</span>}</button>)}</nav>
      <div className="sidebar-spacer" />
      <div className="streak-card"><div className="streak-icon"><Flame size={18} /></div><div><b>Build the habit</b><p>One focused problem a day adds up.</p></div></div>
      <p className="sidebar-foot">Progress saves on this device</p>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>STUDY SPACE</span><ArrowRight size={13} /><b>{page}</b></div><div className="topbar-right"><div className="avatar" aria-label="Your local profile">P</div></div></header>
      <div className="content-wrap">
        <div className="welcome-row"><div><p className="eyebrow">YOUR INTERVIEW PRACTICE, MADE CLEAR</p><h1>{sectionTitle}</h1><p className="welcome-copy">A steady route from pattern recognition to confident problem solving.</p></div><div className="date-pill"><span className="date-dot" /> {TOTAL_ALL} PROBLEMS</div></div>

        {page === 'Today' && <>
          <section className="hero-panel" aria-label="Current study plan"><div className="hero-copy"><div className="today-tag"><Sparkles size={14} /> UP NEXT · DAY {today.day}</div><h2>{today.title}</h2><p className="hero-pattern">Pattern focus: <b>{today.pattern}</b></p><p className="hero-description">{today.topics}. Learn the signal, try a problem, then explain your approach out loud.</p><button className="primary-button" onClick={() => { setPage('Roadmap'); setOpenDays((current) => current.includes(today.day) ? current : [...current, today.day]) }}>Open today&apos;s practice <ArrowRight size={16} /></button></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><span className="art-node node-one">in</span><span className="art-node node-two">∑</span><span className="art-node node-three">out</span><span className="art-core"><Code2 size={26}/></span></div></section>
          <div className="metric-grid"><article className="metric-card"><div className="metric-icon"><Check size={17} /></div><p>Roadmap completed</p><strong>{roadmapDone}<span> / {TOTAL_ROADMAP}</span></strong><div className="mini-progress"><span style={{ width: `${progress}%` }} /></div></article><article className="metric-card"><div className="metric-icon warm"><Flame size={17} /></div><p>Current focus</p><strong className="metric-text">{today.pattern}</strong><span className="metric-note">Your next recommended pattern</span></article><article className="metric-card"><div className="metric-icon lilac"><Target size={17} /></div><p>Total solved</p><strong>{totalDone}<span> / {TOTAL_ALL}</span></strong><span className="metric-note">{extraDsaDone}/{TOTAL_EXTRA_DSA} extra DSA · {sqlDone}/{TOTAL_SQL} SQL</span></article></div>
          <div className="section-heading"><div><h2>Today&apos;s three</h2><p>Practice in order, then review the pattern note.</p></div><button className="text-button" onClick={() => navigate('Roadmap')}>Full roadmap <ArrowRight size={15}/></button></div>
          <div className="today-list">{today.qs.map((question, index) => <QuestionRow key={question.id} question={question} day={today} done={!!done[question.id]} expanded={openQuestion === question.id} onToggle={() => toggleDone(question.id)} onExpand={() => setOpenQuestion(openQuestion === question.id ? null : question.id)} index={index} />)}</div>
          <PatternSpotlight pattern={today.pattern} onBrowse={() => navigate('Patterns')} />
          <div className="extra-tracks-grid">
            <button className="track-card" onClick={() => navigate('Extra DSA')}>
              <span className="track-icon"><Layers size={18} /></span>
              <span className="track-copy"><b>Extra DSA 100</b><span>{extraDsaDone} / {TOTAL_EXTRA_DSA} solved · Arrays, Matrix, DP, Graphs</span></span>
              <ArrowRight size={16} />
            </button>
            <button className="track-card" onClick={() => navigate('SQL')}>
              <span className="track-icon sql"><Database size={18} /></span>
              <span className="track-copy"><b>SQL Bank 169</b><span>{sqlDone} / {TOTAL_SQL} solved · LeetCode, DataLemur, HackerRank</span></span>
              <ArrowRight size={16} />
            </button>
          </div>
        </>}

        {page === 'Roadmap' && <>
          <div className="roadmap-tools"><label className="search-box"><Search size={17}/><span className="sr-only">Search problems, patterns, or days</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search problems, patterns, or #" /></label><label className="select-wrap"><span className="sr-only">Filter roadmap phase</span><select value={phase} onChange={(event) => setPhase(Number(event.target.value))}><option value={0}>All phases</option>{phases.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.name}</option>)}</select><ChevronDown size={15}/></label></div>
          <p className="result-count">{search ? `${filteredQuestions.length} matching problems` : `${visibleDays.length} study days · ${visibleDays.length * 3} curated problems`}</p>
          {search ? <div className="today-list search-results">{filteredQuestions.map(({ question, day }, index) => <QuestionRow key={question.id} question={question} day={day} done={!!done[question.id]} expanded={openQuestion === question.id} onToggle={() => toggleDone(question.id)} onExpand={() => setOpenQuestion(openQuestion === question.id ? null : question.id)} index={index} />)}</div> : visibleDays.map((day) => <article className="day-card" key={day.day}><button className="day-summary" onClick={() => toggleDay(day.day)} aria-expanded={openDays.includes(day.day)} aria-controls={`day-${day.day}`}><span className="day-number">{String(day.day).padStart(2, '0')}</span><span className="day-main"><b>{day.title}</b><span>{day.pattern} <i>·</i> {day.topics}</span></span><span className="day-progress">{day.qs.filter((question) => done[question.id]).length}/3</span><ChevronDown size={17} className={`day-chevron ${openDays.includes(day.day) ? 'rotated' : ''}`} /></button>{openDays.includes(day.day) && <div className="day-questions" id={`day-${day.day}`}>{day.qs.map((question, index) => <QuestionRow key={question.id} question={question} day={day} done={!!done[question.id]} expanded={openQuestion === question.id} onToggle={() => toggleDone(question.id)} onExpand={() => setOpenQuestion(openQuestion === question.id ? null : question.id)} index={index} />)}</div>}</article>)}
        </>}

        {page === 'Extra DSA' && <>
          <p className="intro-line">100 additional LeetCode problems curated for pattern breadth and company-tag coverage, deduplicated against the 70-day roadmap.</p>
          <div className="roadmap-tools">
            <label className="search-box"><Search size={17}/><span className="sr-only">Search extra DSA problems</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, LC #, pattern, or company" /></label>
            <label className="select-wrap"><span className="sr-only">Filter by difficulty</span><select value={extraDifficulty} onChange={(event) => setExtraDifficulty(event.target.value)}><option value="All">All difficulties</option><option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option></select><ChevronDown size={15}/></label>
            <label className="select-wrap"><span className="sr-only">Filter by pattern</span><select value={extraPattern} onChange={(event) => setExtraPattern(event.target.value)}><option value="All">All patterns</option>{extraPatterns.map((pat) => <option key={pat} value={pat}>{pat}</option>)}</select><ChevronDown size={15}/></label>
          </div>
          <p className="result-count">{filteredExtraDsa.length} problems · {filteredExtraDsa.filter((item) => done[item.id]).length} solved</p>
          <div className="today-list search-results">
            {filteredExtraDsa.map((item, index) => <ExtraDsaRow key={item.id} item={item} done={!!done[item.id]} expanded={openQuestion === item.id} onToggle={() => toggleDone(item.id)} onExpand={() => setOpenQuestion(openQuestion === item.id ? null : item.id)} index={index} />)}
            {filteredExtraDsa.length === 0 && <div className="empty-state">No extra DSA problems match your filters.</div>}
          </div>
        </>}

        {page === 'SQL' && <>
          <p className="intro-line">169 SQL problems across LeetCode, DataLemur company-labelled interview scenarios, and HackerRank fundamentals.</p>
          <div className="roadmap-tools">
            <label className="search-box"><Search size={17}/><span className="sr-only">Search SQL problems</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search SQL title, company, platform, or ID" /></label>
            <label className="select-wrap"><span className="sr-only">Filter by platform</span><select value={sqlPlatform} onChange={(event) => setSqlPlatform(event.target.value)}><option value="All">All platforms</option>{sqlPlatforms.map((plat) => <option key={plat} value={plat}>{plat}</option>)}</select><ChevronDown size={15}/></label>
            <label className="select-wrap"><span className="sr-only">Filter by difficulty</span><select value={sqlDifficulty} onChange={(event) => setSqlDifficulty(event.target.value)}><option value="All">All difficulties</option><option value="Easy">Easy</option><option value="Easy–Medium">Easy–Medium</option><option value="Medium">Medium</option><option value="Hard">Hard</option></select><ChevronDown size={15}/></label>
            <label className="select-wrap"><span className="sr-only">Filter by company</span><select value={sqlCompany} onChange={(event) => setSqlCompany(event.target.value)}><option value="All">All companies</option>{sqlCompanies.map((comp) => <option key={comp} value={comp}>{comp}</option>)}</select><ChevronDown size={15}/></label>
          </div>
          <p className="result-count">{filteredSql.length} problems · {filteredSql.filter((item) => done[item.id]).length} solved</p>
          <div className="today-list search-results">
            {filteredSql.map((item, index) => <SqlRow key={item.id} item={item} done={!!done[item.id]} expanded={openQuestion === item.id} onToggle={() => toggleDone(item.id)} onExpand={() => setOpenQuestion(openQuestion === item.id ? null : item.id)} index={index} />)}
            {filteredSql.length === 0 && <div className="empty-state">No SQL problems match your filters.</div>}
          </div>
        </>}

        {page === 'Patterns' && <><p className="intro-line">Use the prompt clue to recognize a pattern. Then follow the short method and use the tip to avoid a common trap.</p><div className="pattern-grid">{Object.entries(patternNotes).map(([name, note], index) => <article className="pattern-card" key={name}><div className="pattern-card-top"><span className="pattern-index">{String(index + 1).padStart(2, '0')}</span><span className="pattern-count">{roadmap.flatMap((day) => day.qs).filter((question) => questionDay.get(question.id)?.pattern === name).length || '—'} problems</span></div><h2>{name}</h2><p className="pattern-clue">{note.clue}</p><div className="method-block"><h3>How to approach</h3><ol>{note.method.map((step) => <li key={step}>{step}</li>)}</ol></div><div className="tip-block"><Lightbulb size={16}/><p><b>Tip</b>{note.tip}</p></div><button className="pattern-link" onClick={() => { setSearch(name); setPage('Roadmap'); setPhase(0) }}>Practice this pattern <ArrowRight size={15}/></button></article>)}</div></>}

        {page === 'Progress' && <>
          <div className="progress-overview">
            <div className="progress-number"><span>{totalDone}</span><span>/ {TOTAL_ALL} solved overall</span></div>
            <div className="progress-track"><span style={{ width: `${overallProgress}%` }}/></div>
            <p>{totalDone === 0 ? 'Every strong interview starts with the first problem.' : `${overallProgress}% complete across Roadmap, Extra DSA, and SQL.`}</p>
          </div>
          <div className="section-heading progress-heading"><div><h2>Track summary</h2><p>Jump straight into any study track.</p></div></div>
          <div className="phase-list">
            <button className="phase-row" onClick={() => navigate('Roadmap')}><span className="phase-mark">DSA</span><span className="phase-name"><b>70-Day Core Roadmap</b><span>10 phases · 70 study days</span></span><span className="phase-bar"><span style={{ width: `${roadmapDone / TOTAL_ROADMAP * 100}%` }}/></span><span className="phase-total">{roadmapDone}<i>/{TOTAL_ROADMAP}</i></span><ArrowDownRight size={16}/></button>
            <button className="phase-row" onClick={() => navigate('Extra DSA')}><span className="phase-mark">100</span><span className="phase-name"><b>Extra DSA 100</b><span>Pattern breadth &amp; company-tag practice</span></span><span className="phase-bar"><span style={{ width: `${extraDsaDone / TOTAL_EXTRA_DSA * 100}%` }}/></span><span className="phase-total">{extraDsaDone}<i>/{TOTAL_EXTRA_DSA}</i></span><ArrowDownRight size={16}/></button>
            <button className="phase-row" onClick={() => navigate('SQL')}><span className="phase-mark">SQL</span><span className="phase-name"><b>SQL Bank 169</b><span>LeetCode · DataLemur · HackerRank</span></span><span className="phase-bar"><span style={{ width: `${sqlDone / TOTAL_SQL * 100}%` }}/></span><span className="phase-total">{sqlDone}<i>/{TOTAL_SQL}</i></span><ArrowDownRight size={16}/></button>
          </div>
          <div className="section-heading progress-heading"><div><h2>Roadmap phase breakdown</h2><p>See where you have built momentum and what is next.</p></div></div>
          <div className="phase-list">{phases.map((item) => { const days = roadmap.filter((day) => day.ph === item.id); const total = days.flatMap((day) => day.qs).length; const phaseDone = days.flatMap((day) => day.qs).filter((question) => done[question.id]).length; return <button className="phase-row" key={item.id} onClick={() => { setPhase(item.id); navigate('Roadmap'); setPhase(item.id) }}><span className="phase-mark">{item.label}</span><span className="phase-name"><b>{item.name}</b><span>{days.length} study days</span></span><span className="phase-bar"><span style={{ width: `${total ? phaseDone / total * 100 : 0}%` }}/></span><span className="phase-total">{phaseDone}<i>/{total}</i></span><ArrowDownRight size={16}/></button> })}</div>
          <div className="study-note"><div><b>Progress is saved on this device</b><p>Your checkmarks stay in this browser.</p></div></div>
        </>}
        <footer className="page-footer"><span>Made for thoughtful practice.</span><span>{TOTAL_ALL} problems <i>·</i> {TOTAL_ROADMAP} roadmap <i>·</i> {TOTAL_EXTRA_DSA} extra DSA <i>·</i> {TOTAL_SQL} SQL</span></footer>
      </div>
    </main>
    <nav className="mobile-nav" aria-label="Mobile navigation">{pages.map(({ name, icon: Icon }) => <button key={name} className={page === name ? 'active' : ''} onClick={() => navigate(name)} aria-current={page === name ? 'page' : undefined}><Icon size={19}/><span>{name}</span></button>)}</nav>
  </div>
}

function QuestionRow({ question, day, done, expanded, onToggle, onExpand, index }: { question: Question; day: Day; done: boolean; expanded: boolean; onToggle: () => void; onExpand: () => void; index: number }) {
  const note = patternNotes[day.pattern] || fallbackNote
  const difficulty = question.d === 'E' ? 'Easy' : question.d === 'M' ? 'Medium' : 'Hard'
  return <div className={`question-wrap ${done ? 'is-done' : ''}`}><div className="question-row"><label className="check-label"><input type="checkbox" checked={done} onChange={onToggle} aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${question.t}`} /><span className="custom-check">{done && <Check size={13}/>}</span></label><span className="question-index">{String(index + 1).padStart(2, '0')}</span><div className="question-info"><a href={question.url} target="_blank" rel="noreferrer">{question.t}<ExternalLink size={13}/></a><span>#{question.num} <i>·</i> {difficulty} <i>·</i> {day.pattern}</span></div><span className={`difficulty ${question.d.toLowerCase()}`}>{difficulty}</span><button className="hint-button" onClick={onExpand} aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} solution approach for ${question.t}`}><Lightbulb size={16}/></button></div>{expanded && <div className="question-hint"><div className="hint-heading"><Lightbulb size={15}/><b>Try this approach</b><button onClick={onExpand} aria-label="Close approach"><X size={15}/></button></div><p><b>Pattern signal:</b> {note.clue}</p><ol>{note.method.map((step) => <li key={step}>{step}</li>)}</ol><p className="hint-tip"><b>Watch for:</b> {note.tip}</p></div>}</div>
}

function ExtraDsaRow({ item, done, expanded, onToggle, onExpand, index }: { item: ExtraDsaProblem; done: boolean; expanded: boolean; onToggle: () => void; onExpand: () => void; index: number }) {
  const note = getPatternNote(item.pattern)
  const diffClass = item.difficulty === 'Easy' ? 'e' : item.difficulty === 'Medium' ? 'm' : 'h'
  const hasSpecificCompany = !item.company.startsWith('Company-tag / recurring-pattern')
  return <div className={`question-wrap ${done ? 'is-done' : ''}`}>
    <div className="question-row">
      <label className="check-label"><input type="checkbox" checked={done} onChange={onToggle} aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${item.title}`} /><span className="custom-check">{done && <Check size={13}/>}</span></label>
      <span className="question-index">{String(index + 1).padStart(2, '0')}</span>
      <div className="question-info">
        <a href={item.url} target="_blank" rel="noreferrer">{item.title}<ExternalLink size={13}/></a>
        <span>{item.platformId} <i>·</i> {item.pattern}{hasSpecificCompany ? ` · ${item.company}` : ''}</span>
      </div>
      <span className={`difficulty ${diffClass}`}>{item.difficulty}</span>
      <button className="hint-button" onClick={onExpand} aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} approach for ${item.title}`}><Lightbulb size={16}/></button>
    </div>
    {expanded && <div className="question-hint">
      <div className="hint-heading"><Lightbulb size={15}/><b>Try this approach</b><button onClick={onExpand} aria-label="Close approach"><X size={15}/></button></div>
      <p><b>Pattern signal:</b> {note.clue}</p>
      <ol>{note.method.map((step) => <li key={step}>{step}</li>)}</ol>
      <p className="hint-tip"><b>Watch for:</b> {note.tip}</p>
      <p className="hint-tip"><b>Evidence:</b> {item.company}</p>
    </div>}
  </div>
}

function SqlRow({ item, done, expanded, onToggle, onExpand, index }: { item: SqlProblem; done: boolean; expanded: boolean; onToggle: () => void; onExpand: () => void; index: number }) {
  const diffClass = item.difficulty === 'Easy' ? 'e' : item.difficulty === 'Easy–Medium' ? 'em' : item.difficulty === 'Medium' ? 'm' : 'h'
  return <div className={`question-wrap ${done ? 'is-done' : ''}`}>
    <div className="question-row">
      <label className="check-label"><input type="checkbox" checked={done} onChange={onToggle} aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${item.title}`} /><span className="custom-check">{done && <Check size={13}/>}</span></label>
      <span className="question-index">{String(index + 1).padStart(2, '0')}</span>
      <div className="question-info">
        <a href={item.url} target="_blank" rel="noreferrer">{item.title}<ExternalLink size={13}/></a>
        <span>{item.platform} <i>·</i> {item.platformId} <i>·</i> {item.company}</span>
      </div>
      <span className="platform-badge">{item.platform}</span>
      <span className={`difficulty ${diffClass}`}>{item.difficulty}</span>
      <button className="hint-button" onClick={onExpand} aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} details for ${item.title}`}><Lightbulb size={16}/></button>
    </div>
    {expanded && <div className="question-hint">
      <div className="hint-heading"><Database size={15}/><b>Problem details</b><button onClick={onExpand} aria-label="Close details"><X size={15}/></button></div>
      <p><b>Topic:</b> {item.topic}</p>
      <p><b>Company / Source:</b> {item.company} ({item.platform} · {item.platformId})</p>
      <p className="hint-tip"><b>Practice tip:</b> Write in PostgreSQL/MySQL-compatible syntax; use CTEs and window functions (`ROW_NUMBER`, `DENSE_RANK`, `LAG`/`LEAD`) where appropriate.</p>
    </div>}
  </div>
}

function PatternSpotlight({ pattern, onBrowse }: { pattern: string; onBrowse: () => void }) {
  const note = patternNotes[pattern] || fallbackNote
  return <section className="spotlight"><div className="spotlight-symbol"><Lightbulb size={20}/></div><div className="spotlight-copy"><span>QUICK PATTERN NOTE</span><b>{pattern}: what to look for</b><p>{note.clue}</p></div><button onClick={onBrowse} aria-label="Browse all pattern guides"><ArrowRight size={18}/></button></section>
}
