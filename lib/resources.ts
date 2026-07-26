/**
 * Static keyword → curated resource lookup.
 *
 * DELIBERATE SCOPE DECISION (not an oversight):
 * This is a placeholder for future embedding-based RAG (e.g. FAISS / pgvector).
 * See context.md Section 4 and Section 13 — semantic retrieval is roadmap-only
 * for this hackathon MVP. A deterministic keyword map is more reliable in a
 * live demo than a vector search that might return irrelevant links under
 * time pressure.
 *
 * KNOWN LIMITATION (custom topics):
 * Users may type any free-text topic. Those sessions still get full AI coaching,
 * but curated resource links only match improvement areas against this fixed map
 * (core topics). Unmatched areas return [] and the UI hides ResourceLinks —
 * we do NOT ask the LLM to invent URLs (hallucination risk).
 */

export type ResourceLink = {
  title: string;
  url: string;
};

/**
 * Keys are lowercase keywords matched via case-insensitive substring checks
 * against each improvement-area string from the evaluator.
 */
export const RESOURCE_MAP: Record<string, ResourceLink[]> = {
  // --- Dynamic Programming ---
  "dynamic programming": [
    {
      title: "Dynamic Programming — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/dynamic-programming/",
    },
    {
      title: "DP Patterns Overview — NeetCode",
      url: "https://neetcode.io/courses/advanced-algorithms/1",
    },
    {
      title: "Dynamic Programming — CP-Algorithms",
      url: "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html",
    },
  ],
  memoization: [
    {
      title: "Memoization — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/memoization-1/",
    },
    {
      title: "Top-down vs Bottom-up DP — Programiz",
      url: "https://www.programiz.com/dsa/dynamic-programming",
    },
  ],
  tabulation: [
    {
      title: "Tabulation (Bottom-up DP) — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/tabulation-vs-memoization/",
    },
    {
      title: "Dynamic Programming — Programiz",
      url: "https://www.programiz.com/dsa/dynamic-programming",
    },
  ],
  overlapping: [
    {
      title: "Overlapping Subproblems — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/overlapping-subproblems-property-in-dynamic-programming-dp-1/",
    },
    {
      title: "Optimal Substructure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/optimal-substructure-property-in-dynamic-programming-dp-2/",
    },
  ],

  // --- Arrays / Strings ---
  "arrays/strings": [
    {
      title: "Array Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/array-data-structure/",
    },
    {
      title: "String Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/string-data-structure/",
    },
    {
      title: "Two Pointers Technique — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/two-pointers-technique/",
    },
  ],
  array: [
    {
      title: "Array Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/array-data-structure/",
    },
    {
      title: "Sliding Window Technique — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/window-sliding-technique/",
    },
  ],
  string: [
    {
      title: "String Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/string-data-structure/",
    },
    {
      title: "Two Pointers Technique — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/two-pointers-technique/",
    },
  ],
  "sliding window": [
    {
      title: "Sliding Window Technique — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/window-sliding-technique/",
    },
    {
      title: "Sliding Window Patterns — LeetCode Discuss",
      url: "https://leetcode.com/discuss/study-guide/786020/python-simple-explanation-for-easy-medium-hard-sliding-window",
    },
  ],
  "two pointer": [
    {
      title: "Two Pointers Technique — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/two-pointers-technique/",
    },
    {
      title: "Two Pointers — Interview Cake",
      url: "https://www.interviewcake.com/concept/java/two-pointers",
    },
  ],

  // --- Trees / Graphs ---
  "trees/graphs": [
    {
      title: "Tree Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/introduction-to-tree-data-structure-and-algorithm-tutorials/",
    },
    {
      title: "Graph Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/",
    },
    {
      title: "BFS vs DFS — Programiz",
      url: "https://www.programiz.com/dsa/graph-bfs",
    },
  ],
  tree: [
    {
      title: "Binary Tree — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/binary-tree-data-structure/",
    },
    {
      title: "Tree Traversals — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/tree-traversals-inorder-preorder-and-postorder/",
    },
  ],
  graph: [
    {
      title: "Graph Data Structure — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/",
    },
    {
      title: "BFS — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/breadth-first-search-or-bfs-for-a-graph/",
    },
  ],
  bfs: [
    {
      title: "Breadth First Search — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/breadth-first-search-or-bfs-for-a-graph/",
    },
    {
      title: "BFS — Programiz",
      url: "https://www.programiz.com/dsa/graph-bfs",
    },
  ],
  dfs: [
    {
      title: "Depth First Search — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/depth-first-search-or-dfs-for-a-graph/",
    },
    {
      title: "DFS — Programiz",
      url: "https://www.programiz.com/dsa/graph-dfs",
    },
  ],
  recursion: [
    {
      title: "Recursion — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/introduction-to-recursion-data-structure-and-algorithm-tutorials/",
    },
    {
      title: "Recursion — Programiz",
      url: "https://www.programiz.com/python-programming/recursion",
    },
  ],
  "base case": [
    {
      title: "Recursion Base Case — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/introduction-to-recursion-data-structure-and-algorithm-tutorials/",
    },
    {
      title: "Thinking Recursively — Programiz",
      url: "https://www.programiz.com/python-programming/recursion",
    },
  ],

  // --- System Design ---
  "system design": [
    {
      title: "System Design Primer (GitHub)",
      url: "https://github.com/donnemartin/system-design-primer",
    },
    {
      title: "System Design — ByteByteGo",
      url: "https://bytebytego.com/",
    },
    {
      title: "Grokking System Design Basics — Educative sample",
      url: "https://www.educative.io/blog/system-design-primer",
    },
  ],
  scalability: [
    {
      title: "Scalability — System Design Primer",
      url: "https://github.com/donnemartin/system-design-primer#performance-vs-scalability",
    },
    {
      title: "Horizontal vs Vertical Scaling — AWS",
      url: "https://docs.aws.amazon.com/wellarchitected/latest/framework/perf_architecture.html",
    },
  ],
  caching: [
    {
      title: "Caching — System Design Primer",
      url: "https://github.com/donnemartin/system-design-primer#cache",
    },
    {
      title: "Caching Strategies — AWS",
      url: "https://aws.amazon.com/caching/",
    },
  ],
  load: [
    {
      title: "Load Balancing — System Design Primer",
      url: "https://github.com/donnemartin/system-design-primer#load-balancer",
    },
    {
      title: "What is Load Balancing? — Nginx",
      url: "https://www.nginx.com/resources/glossary/load-balancing/",
    },
  ],

  // --- Behavioral / STAR ---
  behavioral: [
    {
      title: "STAR Method — The Muse",
      url: "https://www.themuse.com/advice/star-interview-method",
    },
    {
      title: "Behavioral Interview Guide — Indeed",
      url: "https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique",
    },
    {
      title: "Behavioral Questions — LinkedIn Learning article",
      url: "https://www.linkedin.com/pulse/how-answer-behavioral-interview-questions-using-star-method/",
    },
  ],
  star: [
    {
      title: "STAR Method — The Muse",
      url: "https://www.themuse.com/advice/star-interview-method",
    },
    {
      title: "STAR Technique — Indeed",
      url: "https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique",
    },
  ],
  situation: [
    {
      title: "STAR Method Breakdown — The Muse",
      url: "https://www.themuse.com/advice/star-interview-method",
    },
    {
      title: "Behavioral Interview Tips — Indeed",
      url: "https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique",
    },
  ],

  // --- OOP ---
  oop: [
    {
      title: "OOP Concepts — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/object-oriented-programming-oops-concept-in-java/",
    },
    {
      title: "OOP — Programiz",
      url: "https://www.programiz.com/java-programming/oops-concept",
    },
    {
      title: "SOLID Principles — DigitalOcean",
      url: "https://www.digitalocean.com/community/conceptual-articles/s-o-l-i-d-the-first-five-principles-of-object-oriented-design",
    },
  ],
  encapsulation: [
    {
      title: "Encapsulation — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/encapsulation-in-java/",
    },
    {
      title: "Encapsulation — Programiz",
      url: "https://www.programiz.com/java-programming/encapsulation",
    },
  ],
  inheritance: [
    {
      title: "Inheritance — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/inheritance-in-java/",
    },
    {
      title: "Inheritance — Programiz",
      url: "https://www.programiz.com/java-programming/inheritance",
    },
  ],
  polymorphism: [
    {
      title: "Polymorphism — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/polymorphism-in-java/",
    },
    {
      title: "Polymorphism — Programiz",
      url: "https://www.programiz.com/java-programming/polymorphism",
    },
  ],
  abstraction: [
    {
      title: "Abstraction — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/abstraction-in-java-2/",
    },
    {
      title: "Abstract Class vs Interface — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/difference-between-abstract-class-and-interface-in-java/",
    },
  ],
  solid: [
    {
      title: "SOLID Principles — DigitalOcean",
      url: "https://www.digitalocean.com/community/conceptual-articles/s-o-l-i-d-the-first-five-principles-of-object-oriented-design",
    },
    {
      title: "SOLID — GeeksforGeeks",
      url: "https://www.geeksforgeeks.org/solid-principle-in-programming-understand-with-real-life-examples/",
    },
  ],
};

/**
 * Match improvement areas to resource links via simple case-insensitive
 * substring checks. Dedupes by URL. Returns [] when nothing matches.
 */
export function findResourcesForAreas(improvementAreas: string[]): ResourceLink[] {
  const matchedByUrl = new Map<string, ResourceLink>();
  const keywords = Object.keys(RESOURCE_MAP);

  for (const area of improvementAreas) {
    const areaLower = area.toLowerCase().trim();
    if (!areaLower) continue;

    for (const keyword of keywords) {
      // Prefer: improvement area mentions a known keyword
      // Also allow short area phrases that are themselves a keyword fragment
      // (e.g. area "tree" matching key "trees/graphs") when area is long enough
      // to avoid matching every key on tiny/empty strings.
      const areaMentionsKeyword = areaLower.includes(keyword);
      const keywordContainsArea =
        areaLower.length >= 3 && keyword.includes(areaLower);

      if (areaMentionsKeyword || keywordContainsArea) {
        for (const link of RESOURCE_MAP[keyword]) {
          matchedByUrl.set(link.url, link);
        }
      }
    }
  }

  return Array.from(matchedByUrl.values());
}
