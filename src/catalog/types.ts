export interface Issue {
  /** Stable ID: "<series-file-name>/<issue-label>", e.g. "hawkeye-2012/7". Read progress is stored against this. */
  id: string;
  /** Issue number as printed: "7", "25.1", "Annual 1". */
  label: string;
  title?: string;
  /** "YYYY" or "YYYY-MM". */
  date?: string;
  cover?: string;
}

export interface Series {
  /** The YAML file name without extension. */
  id: string;
  title: string;
  volume?: string;
  startYear: number;
  endYear?: number;
  ongoing: boolean;
  characters: string[];
  events: string[];
  cover?: string;
  issues: Issue[];
}

export interface Catalog {
  generatedAt: string;
  series: Series[];
}
