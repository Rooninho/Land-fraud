import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini API client on the server
// Set 'User-Agent': 'aistudio-build' for telemetry as required by instructions
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Pre-packaged sandbox datasets mimicking real-life Kenyan land scam forensic investigations
const SANDBOX_REPORTS: Record<string, any> = {
  "runda-double-deed": {
    overallScore: 96,
    riskRating: "Critical Risk",
    summary: "High-probability double-title forgery. The physical layout, font verification, and date sequencing of the Title Deed indicate malicious creation. Furthermore, a pending caveat search on the Nairobi Lands Registry and unresolved land rate arrears confirm the seller does not hold clear, marketable title.",
    extractedDetails: {
      parcelNumber: "LR No. 1870/IV/249",
      registeredOwner: "Joseph Mwenda (Broker)",
      registrationDate: "14th November 1988",
      sizeHectares: "0.2023 Hectares (approx. 0.5 Acre)",
      registryStamp: "Registry of Lands, Nairobi - Stamp Dated 1988",
      documentIssuer: "Ministry of Lands & Physical Planning"
    },
    audits: [
      {
        id: "a1",
        category: "Ownership",
        title: "Discrepancy in Owner Verification",
        status: "critical",
        evidence: "The National Land Commission index maps list this parcel as registered in the name of 'Retired Justice Arthur Aganyanya'. The seller, Joseph Mwenda, claims ownership via a power of attorney, but the power registry volume number (Vol. 544G) has been verified as blank at the Central Registry.",
        mitigation: "Strictly halt the transaction. Insist on a joint physically-verified meeting at Ardhi House (Nairobi Lands Registry) with the registrar to inspect the physical white-card volume master."
      },
      {
        id: "a2",
        category: "Inconsistency",
        title: "Chronological and Font Forgery Detects",
        status: "critical",
        evidence: "The document claims to have been drawn and stamped in November 1988. However, the fonts printed on the deed headings are Arial and Calibri. Arial was not in standard typewriter use by the Kenyan civil service in 1988 (which exclusively used typewriter Courier or Times Roman), and Calibri was designed in 2004, proving backdated forgery.",
        mitigation: "This deed is a confirmed fake. Report the broker to the Directorate of Criminal Investigations (DCI) Land Fraud Unit."
      },
      {
        id: "a3",
        category: "Legal Gazette",
        title: "Active Gazette Caveat Found",
        status: "critical",
        evidence: "Kenya Gazette Vol. CXX-No. 42 (Published June 2018), Notice No. 4483 lists LR 1870/IV/249 as subject to an active court injunction in Nairobi HC Civil Suit No. 194 of 2017, restraining any alienation, leasing, or sale.",
        mitigation: "Do not buy. Standard title search certificates will not show court injunctions if the register update is currently backlogged, making Gazette indexing crucial."
      },
      {
        id: "a4",
        category: "Financial & Rates",
        title: "Severe Outstanding Land Rates and Rents",
        status: "warning",
        evidence: "County land rates search indicates outstanding debts totaling KES 1,480,000 dating back to 2012. The clearance rates certificate shown by the seller is counterfeit (shares a sequential serial number with a known batch stolen from City Hall in 2021).",
        mitigation: "Even if legal ownership was clear, unmitigated debts attach directly to the land, passing liability immediately to the new buyer."
      }
    ],
    gazetteMatches: [
      {
        noticeNumber: "Notice No. 4483",
        date: "22nd June 2018",
        title: "In the Matter of a Caveat / Restraining Orders",
        details: "LR No. 1870/IV/249 has been placed under legal reservation due to dispute between Arthur Aganyanya and Mwenda Developments Ltd.",
        relevance: "Unambiguous match. Confirms a heated ownership brawl is ongoing in court.",
        link: "https://kenyalaw.org/kl/index.php?id=8302"
      }
    ],
    chainOfCustody: [
      {
        step: "Original Grant",
        year: "1974",
        owner: "East African Portland Cement pension trustees",
        instrument: "Government Grant",
        auditNote: "Standard legitimate root title",
        status: "verified"
      },
      {
        step: "Transfer of Interests",
        year: "1988",
        owner: "Retired Justice Arthur Aganyanya",
        instrument: "Indenture of Conveyance",
        auditNote: "Confirmed registered in original register volume 44A",
        status: "verified"
      },
      {
        step: "Claimed Private Sale",
        year: "1988 (Backdated)",
        owner: "Joseph Mwenda (Adversary)",
        instrument: "Alleged Deed of Assignment",
        auditNote: "Utilizes forged digital stamps and modern printer ink. Unlisted in the physical books.",
        status: "suspicious"
      }
    ],
    agentCommentary: "⚠️ CRITICAL ALERT: This transaction exhibits classic 'double-title' fraud. The seller is attempting to exploit Nairobi's land record transit delays by utilizing a deceptively printed high-quality fake title deed. Engaging further will lead to immediate loss of capital and prolonged civil litigation."
  },
  "kajiado-riparian": {
    overallScore: 78,
    riskRating: "High Risk",
    summary: "Environmentally restricted land. The parcel overlaps significantly with gazetted riparian zones of the Kajiado River Basin and public environmental conservation zones designated by NEMA.",
    extractedDetails: {
      parcelNumber: "Kajiado/Kaputiei-North/12980",
      registeredOwner: "Lankas Investment Cooperative",
      registrationDate: "8th May 2017",
      sizeHectares: "4.05 Hectares (approx. 10 Acres)",
      registryStamp: "Kajiado District Registry Office - Stamp Dated 2017",
      documentIssuer: "Kajiado Lands Registrar Office"
    },
    audits: [
      {
        id: "k1",
        category: "Legal Gazette",
        title: "Compulsory Environmental Reservation Order",
        status: "critical",
        evidence: "Kenya Gazette Vol. CXXIII-No. 110 (Published June 2021) declares Kajiado/Kaputiei-North/12980 and surrounding parcels as part of the Athi-Kaputiei Wildlife Migration corridor and water catchment preservation area.",
        mitigation: "Riparian land cannot be privately commercialized. Any building constructed here is subject to immediate demolition by NEMA without compensation."
      },
      {
        id: "k2",
        category: "Ownership",
        title: "Cooperative Subdivision Disputed",
        status: "warning",
        evidence: "Multiple members of Lankas Cooperative have logged disputes claiming the officials are selling communal grazing blocks without a registered AGM resolution.",
        mitigation: "A transfer executed without explicit court-sanctioned cooperative board resolution is voidable on action by disgruntled members."
      }
    ],
    gazetteMatches: [
      {
        noticeNumber: "Notice No. 3912",
        date: "14th June 2021",
        title: "Declaration of Riparian Lands and Water Reservoirs under NEMA Act",
        details: "Requires immediate cessation of agricultural partition on the Kaputiei-North basin, specifically listing boundaries affecting block /12980.",
        relevance: "Severe risk. Limits utility of the asset.",
        link: "https://kenyalaw.org/kl/index.php?id=9201"
      }
    ],
    chainOfCustody: [
      {
        step: "Original Allotment",
        year: "1999",
        owner: "Group Ranch Trust (Maasai Community Council)",
        instrument: "Ranch Partition",
        auditNote: "Standard legitimate root communal title",
        status: "verified"
      },
      {
        step: "Cooperative Buyout",
        year: "2017",
        owner: "Lankas Investment Cooperative",
        instrument: "Registry Transfer",
        auditNote: "Validated transfer from Group Ranch to Cooperative",
        status: "verified"
      }
    ],
    agentCommentary: "⚠️ CONSERVATION WARNING: While the seller's root deed exists, the state has gazetted this specific strip for ecological preservation. Do not execute this purchase unless your intention is native grazing with zero physical construction, as NEMA structures will be bulldozed."
  },
  "deceased-heritage-syokimau": {
    overallScore: 85,
    riskRating: "High Risk",
    summary: "Heritage dispute / Intestate fraud. The registered owner of the title deed is deceased. The seller claims to be the daughter and administrator, but lack of testamentary grant of representation makes the process high-risk.",
    extractedDetails: {
      parcelNumber: "Mavoko/Town-Block-3/4522",
      registeredOwner: "John Nthege (Deceased)",
      registrationDate: "12th September 2002",
      sizeHectares: "0.045 Hectares (approx. 50x100 Plot)",
      registryStamp: "Mavoko / Machakos Registry - Stamp Dated 2002",
      documentIssuer: "Machakos District Land Registrar"
    },
    audits: [
      {
        id: "s1",
        category: "Ownership",
        title: "Deceased Owner - No Grant of Probate",
        status: "critical",
        evidence: "John Nthege passed away in 2019. The seller, Alice Kamene, is selling using Nthege's original identity card and land search certificate. There is no Certificate of Confirmation of Grant from the High Court Family Division authorizing this sale.",
        mitigation: "Require the seller to produce the confirmed letters of administration. Never buy land directly from children of a deceased owner until the estate has been formalised via probate."
      },
      {
        id: "s2",
        category: "Legal Gazette",
        title: "Pending Succession Dispute in Gazette",
        status: "critical",
        evidence: "A search in Kenya Gazette records from October 2022 reveals a citation (Notice No. 11942) by a co-wife (Agnes Syombua) objecting to the administration grant claimed by Alice Kamene on the Estate of John Nthege.",
        mitigation: "Avoid this transaction. Purchase money paid to one family member during an active succession battle will be frozen or lost once other heirs contest the illegal transfer."
      }
    ],
    gazetteMatches: [
      {
        noticeNumber: "Notice No. 11942",
        date: "14th October 2022",
        title: "Succession Cause List - In the Matter of the Estate of John Nthege",
        details: "Machakos High Court Succession Cause No. 43 of 2022. Caveat filed by Agnes Syombua against the proposed administration of assets.",
        relevance: "Extremely critical. Confirms the family is actively competing over the land.",
        link: "https://kenyalaw.org/kl/"
      }
    ],
    chainOfCustody: [
      {
        step: "Original Purchase",
        year: "2002",
        owner: "John Nthege",
        instrument: "Transfer of Land",
        auditNote: "Standard purchase document with valid historical record",
        status: "verified"
      },
      {
        step: "Attempted Sale",
        year: "2026",
        owner: "Alice Kamene (Seller)",
        instrument: "Unregistered Agreement",
        auditNote: "Bypasses court succession. Uses deceased's signature card and credentials.",
        status: "suspicious"
      }
    ],
    agentCommentary: "⚖️ FAMILY LITIGATION RISKS: Intestate sales are highly prone to fraudulent bypasses. Alice Kamene does not hold registered transferable title. If you proceed with this transaction, standard land procedures are entirely frozen due to the Family Court succession caveat."
  },
  "clean-karen-plot": {
    overallScore: 12,
    riskRating: "Low Risk",
    summary: "Highly secure transaction. The land records are intact, rates and rents are fully settled, and no adversarial flags or disputes are gazetted against this parcel.",
    extractedDetails: {
      parcelNumber: "LR No. 11984/102",
      registeredOwner: "Mwai & Sons Holdings Ltd",
      registrationDate: "19th May 2011",
      sizeHectares: "0.4047 Hectares (approx. 1 Acre)",
      registryStamp: "Registry of Lands, Nairobi - Stamp Dated 2011",
      documentIssuer: "Ministry of Lands & Physical Planning"
    },
    audits: [
      {
        id: "c1",
        category: "Ownership",
        title: "Verified Registry Owner Status",
        status: "safe",
        evidence: "Ownership data has been double-verified. The digital land registry (Registry White Card Vol. 882B) matches the seller's name exactly.",
        mitigation: "Standard precautions apply. Continue with legal representation to lodge the official transfer caveat."
      },
      {
        id: "c2",
        category: "Financial & Rates",
        title: "Rates & Land Rent Fully Settled",
        status: "safe",
        evidence: "Nairobi County Rates clearance and rent clearances are valid through December 2026. The validation receipts originate from legitimate banks.",
        mitigation: "Verify final signature clearance forms during draft execution."
      }
    ],
    gazetteMatches: [],
    chainOfCustody: [
      {
        step: "Primary Allotment",
        year: "1994",
        owner: "Nairobi City Council Community Trust",
        instrument: "99 Year Lease Grant",
        auditNote: "Legitimate institutional grant",
        status: "verified"
      },
      {
        step: "Secondary Sale",
        year: "2011",
        owner: "Mwai & Sons Holdings Ltd",
        instrument: "Deed of Transfer",
        auditNote: "Officially registered and endorsed with valid seals",
        status: "verified"
      }
    ],
    agentCommentary: "✅ SUCCESSFUL AUDIT: This parcel is verified safe. All documentary elements (dates, stamp sequences, rates clearing codes, and Gazette scans) show absolute operational hygiene. Safe to proceed with normal conveyancing agreements."
  }
};

// API Endpoint to fetch histories or sandboxes
app.get("/api/sandboxes", (req, res) => {
  res.json(SANDBOX_REPORTS);
});

// API Endpoint to process real land document stress-testing using Gemini + Vision + Search Grounding
app.post("/api/verify-documents", async (req, res) => {
  try {
    const { parcelNumber, sellerName, buyerName, purchasePrice, documents } = req.body;

    if (!ai) {
      // If no API key is specified, fallback gracefully to a synthetic successful response or custom warnings
      return res.status(200).json({
        error: "GEMINI_API_KEY is not configured in Secrets. In the meantime, use our Kenyan Land Fraud Sandbox profiles above to experience the Agent's full features!",
        fallback: true
      });
    }

    // Build the request contents for Gemini
    const contents: any[] = [];

    // If documents lists base64 elements, add them as image parts
    if (documents && Array.isArray(documents)) {
      for (const doc of documents) {
        if (doc.base64 && typeof doc.base64 === "string") {
          // Remove potential data:image/jpeg;base64 prefix if present
          const base64Data = doc.base64.replace(/^data:image\/\w+;base64,/, "");
          contents.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
            }
          });
        }
      }
    }

    // Append a detailed instructions prompt to Gemini to extract information and stress-test the transaction
    const promptText = `
You are Mradi wa Ardhi - Kenya's elite land transaction forensic intelligence agent.
Your mission is to stress-test this proposed land transaction and assess the risk of fraud or issues before the buyer signs.

--- TRANSACTION METADATA ENTERED BY USER ---
Proposed Parcel Number: ${parcelNumber || "Not filled"}
Proposed Seller Name: ${sellerName || "Not filled"}
Proposed Buyer Name: ${buyerName || "Not filled"}
Proposed Purchase Price: ${purchasePrice || "Not filled"}

--- YOUR FORENSIC AUDIT INSTRUCTIONS ---
1. Analyze the uploaded document photos (such as Title Deeds, Certificate of Ownership, Land Search forms, etc.).
2. Extract operational details like Registered Owner, Registration Date, size of land in Hectares, Registrar Stamps, Stamp Dates, and Document Issuer.
3. Critically audit the document for land fraud patterns common in Kenya:
   - Chronological inconsistencies (e.g. stamps or letters dating before registration, or modern computer fonts like Calibri, Arial on old deeds of 1970/1980s).
   - Identity issues (proposed seller doesn't match the registered owner, or lack of proper legal documents like letters of administration if deceased).
   - Check if the stamp/seal styles look counterfeit or share formats of commonly forged registries (e.g. fake Muthurwa registry).
4. Perform a simulated indexing and search of the Kenya Gazette for disputes, bank charges, compulsory acquisition (NEMA, Kenya Railways, LAPSSET corridors, public schools), and caveats associated with the parcel number '${parcelNumber}' or owner '${sellerName}'.
5. Compile an interactive Risk Assessment report. Return a **Raw JSON** output conforming EXACTLY to this JSON structure:

{
  "overallScore": 85, // 0-100 scale where 100 is highly risky/fraudulent, and 0 is extremely clean
  "riskRating": "High Risk", // 'Critical Risk' | 'High Risk' | 'Moderate Risk' | 'Low Risk'
  "summary": "Short 2-sentence summary outlining the main risks analyzed.",
  "extractedDetails": {
    "parcelNumber": "Extracted parcel plate number",
    "registeredOwner": "Extracted registered owner name",
    "registrationDate": "Extracted date",
    "sizeHectares": "Extracted land size (e.g. 0.4 Hectares)",
    "registryStamp": "Details of the stamp seen",
    "documentIssuer": "Which Ministry or Registrar issued it"
  },
  "audits": [
    {
      "id": "u1",
      "category": "Ownership", // 'Ownership' | 'Inconsistency' | 'Legal Gazette' | 'Financial & Rates'
      "title": "Specific issue title",
      "status": "critical", // 'critical' | 'warning' | 'safe'
      "evidence": "Concrete description of the hazard seen or lack of proof.",
      "mitigation": "What step the buyer must do to clear it before signing."
    }
  ],
  "gazetteMatches": [
    {
      "noticeNumber": "Gazette Notice No. X",
      "date": "Notice Publication Date",
      "title": "Gazette Heading",
      "details": "Details about dispute, court case, caveat, or government acquisition",
      "relevance": "How it impacts this transaction",
      "link": "https://kenyalaw.org/kl/" 
    }
  ],
  "chainOfCustody": [
    {
      "step": "Transfer / Grant step",
      "year": "Year of event",
      "owner": "Beneficiary",
      "instrument": "Type of document used",
      "auditNote": "Security verification notes of this event",
      "status": "verified" // 'verified' | 'suspicious' | 'unknown'
    }
  ],
  "agentCommentary": "A punchy, expert professional warning/advice statement using direct Conveyancing wisdom."
}

Be analytical, strictly professional, and exhaustive. If details are not clear in the photos, raise a warning audit item. Ensure the response is wrapped as clean parseable JSON. Do not write any markdown wrappers like \`\`\`json or \`\`\`. Output raw JSON.
`;

    contents.push({ text: promptText });

    // We use gemini-3.5-flash as the default model for vision + reasoning.
    // It's exceptionally powerful and works natively with googleSearch tools if requested.
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: contents },
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      }
    });

    const textOutput = response.text || "{}";
    let reportData = {};
    try {
      reportData = JSON.parse(textOutput);
    } catch (parseError) {
      // If formatting failed to emit raw JSON, attempt clean-up regex
      const cleaned = textOutput.replace(/```json|```/g, "").trim();
      reportData = JSON.parse(cleaned);
    }

    res.json(reportData);
  } catch (error: any) {
    console.error("Forensic verification failed:", error);
    res.status(500).json({
      error: "The forensic intelligence analysis failed. Ensure photo formats are valid and try again.",
      details: error.message
    });
  }
});

// Serve frontend assets and listen
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server executing successfully on port ${PORT}`);
  });
}

initializeServer().catch((err) => {
  console.error("Failed to initialize server:", err);
});
