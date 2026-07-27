/**
 * A generic vocabulary of common technology / tool / platform names, used
 * only to SCORE how "skills-list-like" a block of text is when no explicit
 * "Skills" heading exists. This list is intentionally broad and generic —
 * it is not tailored to any individual résumé.
 */
export const GENERIC_TECH_KEYWORDS: ReadonlySet<string> = new Set(
  [
    "javascript", "typescript", "python", "java", "c", "c++", "c#", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "scala", "perl", "r", "matlab", "dart",
    "html", "html5", "css", "css3", "sass", "less", "tailwind", "bootstrap",
    "react", "reactjs", "react.js", "vue", "vuejs", "angular", "angularjs", "svelte",
    "next.js", "nextjs", "nuxt", "redux", "jquery", "ember", "backbone",
    "node", "node.js", "nodejs", "express", "django", "flask", "fastapi", "spring",
    "spring boot", "laravel", "rails", "ruby on rails", ".net", "asp.net", "dotnet",
    "sql", "mysql", "postgresql", "postgres", "sqlite", "oracle", "mssql",
    "mongodb", "redis", "cassandra", "dynamodb", "elasticsearch", "firebase",
    "firestore", "supabase", "graphql", "rest", "restful", "grpc", "soap",
    "aws", "amazon web services", "azure", "gcp", "google cloud", "cloud",
    "docker", "kubernetes", "k8s", "terraform", "ansible", "jenkins", "ci/cd",
    "cicd", "github actions", "gitlab", "git", "github", "bitbucket",
    "linux", "unix", "windows", "macos", "bash", "shell", "powershell",
    "machine learning", "deep learning", "tensorflow", "pytorch", "keras",
    "scikit-learn", "pandas", "numpy", "nlp", "computer vision", "opencv",
    "data science", "data analysis", "data engineering", "big data", "spark",
    "hadoop", "kafka", "airflow", "etl", "tableau", "power bi", "excel",
    "figma", "sketch", "adobe xd", "photoshop", "illustrator", "invision",
    "agile", "scrum", "kanban", "jira", "confluence", "trello", "asana",
    "microservices", "api", "apis", "json", "xml", "yaml", "oauth", "jwt",
    "webpack", "vite", "babel", "eslint", "npm", "yarn", "pnpm",
    "unit testing", "jest", "mocha", "cypress", "selenium", "junit", "pytest",
    "android", "ios", "flutter", "react native", "xamarin", "unity", "unreal engine",
    "salesforce", "sap", "servicenow", "hubspot", "wordpress", "shopify",
    "blockchain", "solidity", "web3", "devops", "sre", "site reliability",
    "cybersecurity", "penetration testing", "networking", "tcp/ip", "dns",
    "vmware", "virtualization", "sap hana", "power automate", "vba"
  ].map((k) => k.toLowerCase())
);

/** Common English stopwords/connectors that mark prose rather than a list. */
export const PROSE_SIGNAL_WORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "and", "or", "with", "for", "of", "in", "on", "is", "are",
  "was", "were", "has", "have", "had", "to", "as", "by", "at", "from", "that",
  "who", "years", "year", "experience", "experienced", "skilled", "proven",
  "passionate", "dedicated", "focused", "seeking", "results-driven",
  "responsible", "background", "expertise", "strong", "professional",
  "motivated", "detail-oriented", "collaborative", "i", "my", "me"
]);
