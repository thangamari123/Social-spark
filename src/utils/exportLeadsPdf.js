import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function formatLocalDateSlug(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function slugifyCompany(name) {
  return (
    String(name || "social-spark")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "social-spark"
  );
}

function formatDateTime(iso) {
  if (!iso) return "N/A";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

function formatDateOnly(date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
  } catch {
    return formatLocalDateSlug(date);
  }
}

function cleanField(value) {
  const str = String(value ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/[—–]/g, "-")
    .trim();
  return str || "N/A";
}

function describeFilters(filters = {}) {
  const parts = [];
  if (filters.status && filters.status !== "All") {
    parts.push(`Status: ${filters.status}`);
  }
  if (filters.service && filters.service !== "All") {
    parts.push(`Service: ${filters.service}`);
  }
  if (filters.date && filters.date !== "all") {
    const dateLabels = {
      today: "Today",
      "7d": "Last 7 Days",
      "30d": "Last 30 Days",
    };
    parts.push(`Date: ${dateLabels[filters.date] || filters.date}`);
  }
  if (filters.search && filters.search.trim()) {
    parts.push(`Search: "${filters.search.trim()}"`);
  }
  return parts;
}

/**
 * Loads the website logo image in the browser and converts it to a PNG data URL
 * so jsPDF can embed it cleanly while preserving natural aspect ratio.
 * Resolves to null on failure without blocking PDF generation.
 */
export async function loadLogoAsPngDataUrl(url = "/logos/social-spark.webp") {
  if (typeof window === "undefined" || typeof Image === "undefined") {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          resolve(null);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          width,
          height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Generates an A4 Landscape multi-page branded PDF report for website leads.
 * Returns `{ doc, filename }`.
 */
export function buildLeadsPdfReport({
  leads = [],
  filters = {},
  companyName = "Social Spark",
  website = "www.mysocialspark.com",
  logo = null,
} = {}) {
  if (!Array.isArray(leads) || leads.length === 0) {
    throw new Error("No leads available to export.");
  }

  const now = new Date();
  const generatedLabel = formatDateTime(now.toISOString());
  const generatedDate = formatDateOnly(now);
  const dateSlug = formatLocalDateSlug(now);
  const cleanCompany = cleanField(companyName) === "N/A" ? "Social Spark" : String(companyName).trim();
  const cleanWebsite = cleanField(website) === "N/A" ? "www.mysocialspark.com" : String(website).trim();
  const filename = `${slugifyCompany(cleanCompany)}-leads-report-${dateSlug}.pdf`;

  const filterParts = describeFilters(filters);

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const marginX = 14;
  const printableWidth = pageWidth - marginX * 2; // 269mm

  // ---------- Page 1 Header ----------
  const headerTopY = 11;

  if (logo?.dataUrl && logo?.width && logo?.height) {
    try {
      const targetHeight = 12; // mm
      const aspect = logo.width / logo.height;
      const targetWidth = Math.min(44, targetHeight * aspect);
      const finalHeight = targetWidth / aspect;
      const logoY = headerTopY + (13 - finalHeight) / 2;
      doc.addImage(logo.dataUrl, "PNG", marginX, logoY, targetWidth, finalHeight);
    } catch {
      // ignore logo draw error
    }
  }

  // Report Title on right in Primary Blue (#2563EB)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(37, 99, 235);
  doc.text("Website Leads Report", pageWidth - marginX, headerTopY + 6, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(107, 107, 107);
  doc.text(`Generated: ${generatedLabel}`, pageWidth - marginX, headerTopY + 11, { align: "right" });

  // Brand divider rule
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.6);
  doc.line(marginX, 26.5, pageWidth - marginX, 26.5);

  // Report Summary Metadata Strip
  const metaY = 29.5;
  const metaHeight = 12.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, metaY, printableWidth, metaHeight, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138); // #1E3A8A
  doc.text("Total Leads Exported:", marginX + 4, metaY + 5.2);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(17, 17, 17);
  doc.text(String(leads.length), marginX + 41, metaY + 5.2);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 138);
  doc.text("Report Generated:", marginX + 70, metaY + 5.2);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 51, 51);
  doc.text(generatedLabel, marginX + 101, metaY + 5.2);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 138);
  doc.text("Active Filters:", marginX + 4, metaY + 10.1);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 51, 51);
  const filterText = filterParts.length ? filterParts.join("  |  ") : "All Leads (No filters applied)";
  const wrappedFilter = doc.splitTextToSize(filterText, printableWidth - 32)[0];
  doc.text(wrappedFilter, marginX + 28, metaY + 10.1);

  // ---------- Structured Table ----------
  const tableRows = leads.map((lead) => [
    cleanField(lead.id),
    cleanField(lead.name),
    cleanField(lead.phone),
    cleanField(lead.email),
    cleanField(lead.service),
    cleanField(lead.details),
    cleanField(lead.status || "New"),
    formatDateTime(lead.createdAt),
  ]);

  autoTable(doc, {
    startY: 46,
    margin: { left: marginX, right: marginX, top: 22, bottom: 18 },
    tableWidth: printableWidth,
    head: [
      [
        "Lead ID",
        "Customer Name",
        "Phone",
        "Email",
        "Service",
        "Enquiry Message",
        "Status",
        "Submitted Date",
      ],
    ],
    body: tableRows,
    showHead: "everyPage",
    rowPageBreak: "avoid",
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: { top: 2.6, right: 2.4, bottom: 2.6, left: 2.4 },
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
      textColor: [30, 41, 59],
      valign: "top",
      halign: "left",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [37, 99, 235], // #2563EB Primary Blue
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      valign: "middle",
      halign: "left",
      cellPadding: { top: 3, right: 2.4, bottom: 3, left: 2.4 },
    },
    bodyStyles: {
      fillColor: [255, 255, 255],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    // Exact sum = 28 + 30 + 27 + 44 + 28 + 66 + 20 + 26 = 269mm (matches printableWidth)
    columnStyles: {
      0: { cellWidth: 28, fontStyle: "bold", textColor: [30, 58, 138] },
      1: { cellWidth: 30 },
      2: { cellWidth: 27 },
      3: { cellWidth: 44 },
      4: { cellWidth: 28 },
      5: { cellWidth: 66 },
      6: { cellWidth: 20, halign: "center", fontStyle: "bold" },
      7: { cellWidth: 26 },
    },
    didParseCell: (cellData) => {
      if (cellData.section === "head" && cellData.column.index === 6) {
        cellData.cell.styles.halign = "center";
      }
    },
    didDrawPage: (hookData) => {
      if (hookData.pageNumber > 1) {
        if (logo?.dataUrl && logo?.width && logo?.height) {
          try {
            const h = 6.5;
            const w = Math.min(24, h * (logo.width / logo.height));
            doc.addImage(logo.dataUrl, "PNG", marginX, 8.5, w, w / (logo.width / logo.height));
          } catch {
            // ignore logo failure on running header
          }
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(37, 99, 235);
        doc.text("Website Leads Report", pageWidth - marginX, 13, { align: "right" });

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(marginX, 17, pageWidth - marginX, 17);
      }
    },
  });

  // ---------- Consistent Footer Across All Pages ----------
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${cleanCompany} (${cleanWebsite}) · Generated ${generatedDate}`, marginX, pageHeight - 7.5);
    doc.text(`Website Leads Report | Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 7.5, {
      align: "right",
    });
  }

  return { doc, filename };
}

export async function exportLeadsToPdf({ logoUrl = "/logos/social-spark.webp", ...options } = {}) {
  const logo = await loadLogoAsPngDataUrl(logoUrl);
  const { doc, filename } = buildLeadsPdfReport({ ...options, logo });
  doc.save(filename);
  return filename;
}
