export interface DocumentUpload {
  type: 'title_deed' | 'search_cert' | 'rates_clearance' | 'rent_clearance' | 'transfer_consent' | 'seller_id' | 'other';
  name: string;
  base64?: string;
  status: 'pending' | 'analyzing' | 'extracted' | 'error';
  extractedText?: string;
}

export interface ExtractedDetails {
  parcelNumber: string;
  registeredOwner: string;
  registrationDate: string;
  sizeHectares: string;
  registryStamp: string;
  documentIssuer: string;
}

export interface GazetteMatch {
  noticeNumber: string;
  date: string;
  title: string;
  details: string;
  relevance: string;
  link?: string;
}

export interface AuditItem {
  id: string;
  category: 'Ownership' | 'Inconsistency' | 'Legal Gazette' | 'Financial & Rates';
  title: string;
  status: 'critical' | 'warning' | 'safe';
  evidence: string;
  mitigation: string;
}

export interface CustodyStep {
  step: string;
  year: string;
  owner: string;
  instrument: string; // e.g. "Gift", "Allotment Letter", "Transfer"
  auditNote: string;
  status: 'verified' | 'suspicious' | 'unknown';
}

export interface RiskReport {
  overallScore: number; // 0 - 100 scale, where 100 is maximum risk (dangerous)
  riskRating: 'Critical Risk' | 'High Risk' | 'Moderate Risk' | 'Low Risk';
  summary: string;
  extractedDetails: ExtractedDetails;
  audits: AuditItem[];
  gazetteMatches: GazetteMatch[];
  chainOfCustody: CustodyStep[];
  agentCommentary: string;
}

export interface LandTransaction {
  id: string;
  title: string;
  parcelNumber: string;
  sellerName: string;
  buyerName: string;
  purchasePrice: string;
  isSandbox: boolean;
  status: 'draft' | 'analyzing' | 'completed' | 'failed';
  documents: DocumentUpload[];
  report?: RiskReport;
  createdAt: string;
}
