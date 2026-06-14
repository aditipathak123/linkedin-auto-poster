import { buildAgentCard, compactText, scoreAchievements, unique } from "./agentUtils.js";

const AGENT_CARD = buildAgentCard(
  "Activity Analysis Agent",
  "Extracts verified achievements, metrics, and post-worthy themes from coding activity.",
  ["GitHub event summarizer", "Coding platform metric extractor", "Achievement scorer"]
);

function summarizeGitHub(activity = []) {
  const commits = activity.reduce((total, item) => total + (item.commits || 0), 0);
  const repositories = unique(activity.map((item) => item.repository));
  const pullRequests = activity.filter((item) => item.type === "PullRequestEvent").length;
  const issues = activity.filter((item) => item.type === "IssuesEvent").length;

  return {
    commits,
    repositories,
    pullRequests,
    issues,
  };
}

function inferProblemConcepts(problemTitles = [], languages = []) {
  const text = `${problemTitles.join(" ")} ${languages.join(" ")}`.toLowerCase();
  const conceptRules = [
    ["arrays, hashing, and frequency maps", /array|sum|duplicate|hash|anagram|frequency|contains|majority|intersection/],
    ["strings, parsing, and pattern handling", /string|substring|palindrome|roman|prefix|word|valid|parentheses|ransom|needle/],
    ["SQL querying and data filtering", /sql|mysql|employee|customer|department|salary|sales|database|join|rank/],
    ["dynamic programming and recurrence thinking", /climb|house|robber|fib|coin|subsequence|path|dp|minimum|maximum|ways/],
    ["two pointers and sliding window", /two|pointer|window|container|water|three sum|remove duplicates|move zeroes/],
    ["binary search and sorted data", /binary|search|sorted|insert position|sqrt/],
    ["linked-list pointer discipline", /linked list|listnode|merge two sorted lists|cycle|middle/],
    ["trees, recursion, and traversal", /tree|binary tree|depth|traversal|recursive|root|leaf|level order/],
    ["graphs, traversal, and state exploration", /graph|island|bfs|dfs|course|connected|component/],
    ["complexity analysis and implementation discipline", /c\+\+|java|python|javascript|typescript/],
  ];

  return conceptRules
    .filter(([, pattern]) => pattern.test(text))
    .map(([concept]) => concept)
    .slice(0, 5);
}

function buildLearningArc({ githubStats = {}, leetcode = {}, codeforces = {}, codechef = {}, problemConcepts = [] }) {
  const solved = leetcode.solved || codeforces.problemsSolved || 0;
  const hasEngineeringOutput = Boolean(githubStats.commits || githubStats.prs);
  const hasCompetitiveSignal = Boolean(codeforces.rating || codeforces.problemsSolved || codechef.rating || codechef.stars);
  const conceptFocus = problemConcepts.length ? problemConcepts : ["problem decomposition and implementation discipline"];
  const languages = leetcode.languages?.length ? leetcode.languages.join(", ") : "";

  let practiceMode = "steady technical practice";
  if (solved && hasEngineeringOutput) {
    practiceMode = "balancing algorithm practice with engineering output";
  } else if (solved >= 15) {
    practiceMode = "deliberate high-volume problem-solving practice";
  } else if (hasCompetitiveSignal) {
    practiceMode = "competitive programming and speed-building practice";
  } else if (hasEngineeringOutput) {
    practiceMode = "shipping-focused engineering practice";
  }

  const growthSignal = solved
    ? `The strongest signal is not just ${solved} solved problem${solved === 1 ? "" : "s"}, but repeated exposure to ${conceptFocus.slice(0, 3).join(", ")}.`
    : hasEngineeringOutput
      ? "The strongest signal is engineering consistency: small commits and pull requests turning learning into shipped work."
      : "The strongest signal is a learning loop that can become stronger as more platform activity is connected.";

  return {
    conceptFocus,
    languagesPracticed: leetcode.languages || [],
    recentProblems: leetcode.recentAcceptedProblems || [],
    practiceMode,
    growthSignal,
    humanAngle:
      "Frame the week like a serious learner reflecting on uncertainty, debugging, patience, and the small wins that build confidence.",
    readerRelatability:
      "Make another student feel seen: progress is not only about big numbers; it is about understanding why a solution works and carrying that clarity into the next problem.",
    advancedLearnerLens:
      `Use a research-minded tone: observe patterns, extract concepts, and describe the next experiment${languages ? ` while staying grounded in ${languages}` : ""}.`,
  };
}

export async function activityAnalysisAgent(input) {
  const codingStats = input.codingStats || {};
  const projectUpdates = input.projectUpdates || [];
  const github = summarizeGitHub(input.githubActivity);
  const githubStats = input.github || {};
  const leetcode = input.leetcode || {};
  const codeforces = input.codeforces || {};
  const codechef = input.codechef || {};

  const achievements = [];
  const highlights = [];

  if (codingStats.leetcodeSolved || codingStats.problemsSolved || leetcode.solved) {
    const solved = codingStats.leetcodeSolved || codingStats.problemsSolved || leetcode.solved;
    achievements.push(`Solved ${solved} LeetCode/coding problems`);
    highlights.push({ type: "problem-solving", label: "Coding practice", value: solved });
  }

  if (github.commits || githubStats.commits) {
    const commits = github.commits || githubStats.commits;
    achievements.push(`Made ${commits} GitHub commits`);
    highlights.push({ type: "engineering", label: "GitHub commits", value: commits });
  }

  if (githubStats.username) {
    achievements.push(`Tracked GitHub engineering activity for ${githubStats.username}`);
  }

  if (github.repositories.length) {
    achievements.push(`Contributed to ${github.repositories.length} repositories: ${github.repositories.join(", ")}`);
  }

  if (github.pullRequests || githubStats.prs) {
    const pullRequests = github.pullRequests || githubStats.prs;
    achievements.push(`Worked on ${pullRequests} pull request${pullRequests === 1 ? "" : "s"}`);
  }

  if (github.issues) {
    achievements.push(`Tracked or resolved ${github.issues} issue${github.issues === 1 ? "" : "s"}`);
  }

  projectUpdates.forEach((update) => {
    if (typeof update === "string") {
      achievements.push(compactText(update));
    } else if (update?.title) {
      achievements.push(compactText(`${update.title}${update.description ? `: ${update.description}` : ""}`));
    }
  });

  if (codingStats.learned?.length) {
    achievements.push(`Learned ${codingStats.learned.join(", ")}`);
  }

  if (leetcode.languages?.length) {
    achievements.push(`Practiced with ${leetcode.languages.join(", ")} on LeetCode`);
  }

  if (leetcode.recentAcceptedProblems?.length) {
    achievements.push(`Recent accepted problems included ${leetcode.recentAcceptedProblems.slice(0, 5).join(", ")}`);
  }

  const problemConcepts = inferProblemConcepts(leetcode.recentAcceptedProblems || [], leetcode.languages || []);
  const learningArc = buildLearningArc({ githubStats, leetcode, codeforces, codechef, problemConcepts });

  if (problemConcepts.length) {
    achievements.push(`Strengthened concepts around ${problemConcepts.join(", ")}`);
  }

  if (codeforces.rating) {
    achievements.push(`Maintained a Codeforces rating of ${codeforces.rating}`);
  }

  if (codeforces.problemsSolved) {
    achievements.push(`Solved ${codeforces.problemsSolved} Codeforces problems this week`);
  }

  if (codeforces.contestsThisWeek) {
    achievements.push(`Participated in ${codeforces.contestsThisWeek} Codeforces contest${codeforces.contestsThisWeek === 1 ? "" : "s"}`);
  }

  if (codechef.rating || codechef.stars) {
    achievements.push(`Reached CodeChef rating ${codechef.rating ?? "N/A"} with ${codechef.stars ?? "N/A"} stars`);
  }

  if (codechef.username) {
    achievements.push(`Tracked CodeChef profile progress for ${codechef.username}`);
  }

  const cleanAchievements = unique(achievements.map(compactText));
  const confidenceScore = scoreAchievements(cleanAchievements);
  const insightTags = unique(
    cleanAchievements.flatMap((achievement) => {
      const text = achievement.toLowerCase();
      return [
        text.includes("solved") || text.includes("leetcode") ? "problem-solving" : null,
        text.includes("commit") || text.includes("pull request") || text.includes("github") ? "engineering-output" : null,
        text.includes("learned") ? "learning" : null,
        text.includes("built") || text.includes("project") ? "project-building" : null,
        text.includes("codeforces") || text.includes("codechef") ? "competitive-programming" : null,
      ];
    })
  );
  const primaryTheme =
    cleanAchievements.find((achievement) => /built|integrated|project|shipped/i.test(achievement)) ||
    cleanAchievements.find((achievement) => /solved|coding|leetcode|codeforces|codechef/i.test(achievement)) ||
    cleanAchievements[0] ||
    "Consistent learning and building";

  return {
    agent: AGENT_CARD,
    achievements: cleanAchievements,
    highlights,
    primaryTheme,
    confidenceScore,
    insightTags,
    platformNarrative: {
      github:
        githubStats.commits || githubStats.prs
          ? `GitHub showed engineering output with ${githubStats.commits || 0} commit(s) and ${githubStats.prs || 0} pull request(s).`
          : "",
      leetcode:
        leetcode.solved || leetcode.languages?.length
          ? `LeetCode showed problem-solving practice with ${leetcode.solved || 0} solved problem(s) across ${(leetcode.languages || []).join(", ") || "multiple topics"}; inferred focus areas: ${problemConcepts.join(", ") || "mixed fundamentals"}.`
          : "",
      codeforces:
        codeforces.rating || codeforces.problemsSolved
          ? `Codeforces showed competitive programming progress with rating ${codeforces.rating ?? "N/A"} and ${codeforces.problemsSolved || 0} solved problem(s).`
          : "",
      codechef:
        codechef.rating || codechef.stars
          ? `CodeChef showed competitive profile progress with rating ${codechef.rating ?? "N/A"} and ${codechef.stars ?? "N/A"} stars.`
          : "",
    },
    learningSignals: {
      problemConcepts,
      languagesPracticed: leetcode.languages || [],
      recentProblems: leetcode.recentAcceptedProblems || [],
      practiceMode: learningArc.practiceMode,
      growthSignal: learningArc.growthSignal,
      humanAngle: learningArc.humanAngle,
      readerRelatability: learningArc.readerRelatability,
      advancedLearnerLens: learningArc.advancedLearnerLens,
    },
    learningArc,
    recommendedAngle:
      confidenceScore >= 6
        ? "Open with the human learning moment, connect the metrics to concepts strengthened, then close with a research-minded next step."
        : "Keep the post honest, reflective, and focused on the learning loop rather than pretending there was huge progress.",
    summary: cleanAchievements.length
      ? cleanAchievements.slice(0, 4).join("; ")
      : "No major activity detected yet. Encourage consistent learning and setup completion.",
    metrics: {
      github,
      githubStats,
      leetcode,
      codeforces,
      codechef,
      codingStats,
    },
  };
}
