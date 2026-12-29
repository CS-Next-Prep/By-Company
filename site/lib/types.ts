export interface Question {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  frequency: number;
  acceptance: number;
  leetcode_url: string;
}

export interface Company {
  slug: string;
  displayName: string;
  logo: string | null;
  questionCount: number;
  questions: Question[];
}

export interface CompaniesData {
  generatedAt: string;
  source: string;
  sourceDate: string;
  totalCompanies: number;
  companies: Company[];
}

export interface CompanyIndex {
  slug: string;
  displayName: string;
  logo: string | null;
  questionCount: number;
}

export interface QuestionIndex {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  leetcode_url?: string;
  companyCount: number;
  companies: Array<{ slug: string; displayName: string; logo: string | null; frequency: number }>;
}
