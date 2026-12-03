import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LeadSubmission, PdfBatchItem } from '../types';

export function downloadLeadPdf(lead: LeadSubmission) {
  const doc = new jsPDF();

  const companyName = lead.companyName || 'Company Lead Details';
  const studentId = lead.studentId || (lead as any).stuId || 'N/A';
  const businessEmail = (lead as any).email || lead.businessEmail || 'N/A';
  const mobilePhone = (lead as any).mobilePhone || (lead as any).phone || 'N/A';
  const officePhone = (lead as any).officePhone || 'N/A';
  const website = (lead as any).enrichedWebsite || (lead as any).website || lead.websiteOrLinkedin || 'N/A';
  const address = (lead as any).enrichedAddress || (lead as any).address || 'N/A';
  const contactPerson = lead.contactPerson || 'N/A';

  // 1. Header Banner Box
  doc.setFillColor(15, 23, 42); // Dark slate (#0f172a)
  doc.rect(0, 0, 210, 36, 'F');

  // Brand Header
  doc.setTextColor(251, 191, 36); // Amber gold (#fbbf24)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('FUN CLUB ARCADE • ENRICHED LEAD REPORT', 14, 13);

  // Large Company Name in Header
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  const truncatedHeaderTitle = companyName.length > 35 ? companyName.substring(0, 35) + '...' : companyName;
  doc.text(truncatedHeaderTitle.toUpperCase(), 14, 26);

  // Sub-header Info below Banner
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Submitted By: ${studentId} | Contact: ${contactPerson}`, 14, 44);

  // Table Data Mapping
  const tableRows = [
    ['Company Name', companyName],
    ['Submitted By (Student ID)', studentId],
    ['Contact Person', contactPerson],
    ['Email Address', businessEmail],
    ['Mobile Phone', mobilePhone],
    ['Office Phone', officePhone],
    ['Website URL', website],
    ['Full Address', address]
  ];

  // 2. Styled Table with Auto-Wrapping
  autoTable(doc, {
    startY: 49,
    head: [['FIELD', 'DETAILS']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59], // Dark slate #1e293b
      textColor: [251, 191, 36], // Amber #fbbf24
      fontSize: 11,
      fontStyle: 'bold',
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 10,
      textColor: [30, 41, 59],
      cellPadding: 5
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 55, fillColor: [248, 250, 252] }, // Light slate
      1: { cellWidth: 'auto', overflow: 'linebreak' } // Auto-wrap long emails/urls cleanly
    },
    margin: { left: 14, right: 14 }
  });

  // 3. Professional Footer
  const finalY = (doc as any).lastAutoTable?.finalY || 150;
  const nowStr = new Date().toLocaleString();

  doc.setDrawColor(226, 232, 240);
  doc.line(14, finalY + 12, 196, finalY + 12);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated on: ${nowStr} • Enriched Lead Verification`, 14, finalY + 19);
  doc.text('Fun Club Verification Portal', 196, finalY + 19, { align: 'right' });

  // Save PDF file
  const cleanName = companyName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${cleanName}_Enriched_Lead.pdf`);
}

export function downloadBatchLeadPdf(leads: PdfBatchItem[]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const totalLeads = leads.length;
  const dateStr = new Date().toLocaleDateString();

  // 1. Header Banner Box
  doc.setFillColor(15, 23, 42); // Dark slate (#0f172a)
  doc.rect(0, 0, 297, 30, 'F');

  // Brand Header Title
  doc.setTextColor(251, 191, 36); // Amber gold (#fbbf24)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('FUN CLUB ARCADE', 14, 11);

  // Sub Header Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(`FUN CLUB ARCADE - Enriched Lead Report (${totalLeads} Leads) - ${dateStr}`, 14, 22);

  // Table Data Mapping
  const tableRows = leads.map((item, index) => [
    (index + 1).toString(),
    item.companyName || 'N/A',
    item.email || 'N/A',
    item.mobile || 'N/A',
    item.office || 'N/A',
    item.website || 'N/A',
    item.address || 'N/A'
  ]);

  // 2. Styled Table with Auto-Wrapping
  autoTable(doc, {
    startY: 35,
    head: [['No.', 'Company Name', 'Email', 'Mobile', 'Office', 'Website', 'Address']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59], // Dark slate #1e293b
      textColor: [251, 191, 36], // Amber #fbbf24
      fontSize: 9.5,
      fontStyle: 'bold',
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 3
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 12, halign: 'center' },
      1: { cellWidth: 40, overflow: 'linebreak' },
      2: { cellWidth: 48, overflow: 'linebreak' },
      3: { cellWidth: 32, overflow: 'linebreak' },
      4: { cellWidth: 32, overflow: 'linebreak' },
      5: { cellWidth: 42, overflow: 'linebreak' },
      6: { cellWidth: 'auto', overflow: 'linebreak' }
    },
    margin: { left: 14, right: 14 }
  });

  // 3. Footer Timestamp
  const finalY = (doc as any).lastAutoTable?.finalY || 180;
  const nowStr = new Date().toLocaleString();

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated on: ${nowStr} • Fun Club Batch Lead Export (${totalLeads} Leads)`, 14, Math.min(finalY + 10, 200));

  const fileName = `Enriched_Leads_Batch_${totalLeads}_Leads_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}
