/* ============================================================================
 * KIRAYAHUB SITE 2 — LAND RECORDS (KHYAT) & FIXED DEPOSIT (FD) PAGE (land.html)
 * ========================================================================== */
"use strict";

function getFilteredLandPlotsForAllotment() {
  const lfd = state.landFd;
  const d = lfd.allotmentDraft;
  const q = String(d.plotSearch || "").trim().toLowerCase();
  const sf = String(d.plotStatusFilter || "all");
  const allottedSet = new Set();
  for (const a of lfd.allotments || []) {
    if (lfd.editingAllotmentId && a.id === lfd.editingAllotmentId) continue;
    for (const pid of a.allottedPlotIds || []) allottedSet.add(pid);
  }
  return (lfd.plots || []).filter((p) => {
    const isAllotted = allottedSet.has(p.id) || p.status === "Allotted";
    if (sf === "available" && isAllotted) return false;
    if (sf === "allotted" && !isAllotted) return false;
    if (!q) return true;
    return [p.placeMauza, p.khataNo, p.keshraNo, p.originalOwner, p.jamabandiNo]
      .some((v) => String(v || "").toLowerCase().includes(q));
  });
}

function renderAllotmentPlotPickerHtml() {
  const lfd = state.landFd;
  const d = lfd.allotmentDraft;
  const selectedSet = new Set(d.selectedPlotIds || []);
  const filtered = getFilteredLandPlotsForAllotment();
  if (filtered.length === 0) {
    return `<div class="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">No entered land plots match the current search or filter. Add plots first using "+ Add Land / Plot".</div>`;
  }
  const allottedPartnerByPlot = new Map();
  for (const a of lfd.allotments || []) {
    for (const pid of a.allottedPlotIds || []) {
      allottedPartnerByPlot.set(pid, a.partnerName || "Partner");
    }
  }
  return filtered
    .map((p) => {
      const isChecked = selectedSet.has(p.id);
      const ownerPartner = allottedPartnerByPlot.get(p.id);
      const isAllotted = Boolean(ownerPartner) || p.status === "Allotted";
      const totalVal = computeLandPlotTotalValue(p.katha, p.ratePerKatha, p.plotTotalValue);
      const dec = Number(p.surveyDecimal) > 0 ? Number(p.surveyDecimal) : Number(p.originalDecimal) || 0;
      return `
        <button type="button" data-lfd-toggle-plot="${esc(p.id)}" data-testid="lfd-plot-pick-${esc(p.id)}" class="w-full text-left rounded-xl border p-3 transition cursor-pointer flex items-start justify-between gap-3 ${isChecked ? "border-blue-600 bg-blue-50/90 ring-2 ring-blue-500/25" : "border-slate-200 bg-white hover:border-blue-300"}">
          <div class="flex items-start gap-2.5 min-w-0">
            <span class="mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${isChecked ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300 bg-white text-transparent"}">
              ${iconHtml("check", "h-3.5 w-3.5")}
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-extrabold text-slate-900">${esc(p.placeMauza || "Unnamed Mauza")}</span>
                <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-700">Khata ${esc(p.khataNo || "-")} · Keshra ${esc(p.keshraNo || "-")}</span>
                <span class="rounded px-1.5 py-0.5 text-[10px] font-bold ${isAllotted ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}">${isAllotted ? (ownerPartner ? `Allotted (${esc(ownerPartner)})` : "Allotted") : "Available"}</span>
              </div>
              <div class="text-[11px] text-slate-600 mt-0.5">Original Owner: <span class="font-semibold text-slate-800">${esc(p.originalOwner || "-")}</span></div>
            </div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-xs font-mono font-extrabold text-slate-900">${roundMoney2(p.katha)} Katha · ${roundMoney2(dec)} Dec</div>
            <div class="text-[11px] font-mono font-bold text-blue-700">₹${formatINR(totalVal)} <span class="text-slate-400 font-normal">(@₹${formatINR(p.ratePerKatha)}/K)</span></div>
          </div>
        </button>`;
    })
    .join("");
}

function renderAllotmentLiveBadgesHtml() {
  const lfd = state.landFd;
  const d = lfd.allotmentDraft;
  const calc = computeLandAllotmentTotals({
    plots: lfd.plots,
    selectedPlotIds: d.selectedPlotIds,
    rateMode: d.rateMode,
    customRatePerKatha: d.customRatePerKatha,
    customTotalLandValue: d.customTotalLandValue,
    totalPaid: d.totalPaid,
    totalAdjusted: d.totalAdjusted,
  });
  const stCls =
    calc.settlementStatus === "Paid"
      ? "bg-emerald-600 text-white"
      : calc.settlementStatus === "Partial"
      ? "bg-amber-500 text-slate-950"
      : "bg-rose-600 text-white";
  return `
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
      <div class="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">SELECTED PLOTS</div>
        <div class="text-lg font-extrabold font-mono text-slate-900 mt-0.5">${calc.selectedCount} Plot${calc.selectedCount === 1 ? "" : "s"}</div>
      </div>
      <div class="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">TOTAL ALLOTTED LAND</div>
        <div class="text-sm font-extrabold font-mono text-slate-900 mt-1">${calc.totalKatha} Katha · ${calc.totalDecimal} Dec</div>
      </div>
      <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">TOTAL LAND VALUE (₹)</div>
        <div class="text-lg font-extrabold font-mono text-emerald-800 mt-0.5">₹${formatINR(calc.totalLandValue)}</div>
      </div>
      <div class="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">NET SETTLED (PAID+ADJ)</div>
        <div class="text-lg font-extrabold font-mono text-sky-800 mt-0.5">₹${formatINR(calc.netSettled)}</div>
      </div>
      <div class="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">TOTAL BALANCE &amp; STATUS</div>
        <div class="flex items-center justify-between gap-2 mt-0.5">
          <span class="text-base font-extrabold font-mono text-slate-900">₹${formatINR(calc.balanceAmount)}</span>
          <span class="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${stCls}">${esc(calc.settlementStatus)}</span>
        </div>
      </div>
    </div>`;
}

function renderLandLedgerContentHtml() {
  const lfd = state.landFd;
  const sub = lfd.ledgerSubTab || "partner";
  const q = String(lfd.ledgerSearch || "").trim().toLowerCase();
  const filterVal = String(lfd.ledgerFilter || "all");
  const plots = lfd.plots || [];
  const partners = lfd.partners || [];
  const allotments = lfd.allotments || [];

  const allottedPartnerMap = new Map();
  for (const a of allotments) {
    for (const pid of a.allottedPlotIds || []) {
      allottedPartnerMap.set(pid, a.partnerName || "Partner");
    }
  }

  const matchesQuery = (fields) => {
    if (!q) return true;
    return fields.some((f) => String(f || "").toLowerCase().includes(q));
  };

  if (sub === "partner") {
    const filteredAllotments = allotments.filter((a) => {
      if (filterVal.startsWith("partner:") && a.partnerId !== filterVal.slice(8)) return false;
      if (filterVal.startsWith("status:") && a.settlementStatus.toLowerCase() !== filterVal.slice(7)) return false;
      return matchesQuery([a.partnerName, a.allottedPlotSummary, a.cropSeason, a.bataiLeaseMode, a.settlementStatus, a.notes]);
    });
    if (filteredAllotments.length === 0) {
      return `<div class="kh-lfd-card rounded-2xl p-8 text-center text-xs text-slate-500">No partner land allotments match your filter yet. Use <strong>"Allot Land to Partner"</strong> above to create one.</div>`;
    }
    return `
      <div class="space-y-3">
        ${filteredAllotments
          .map((a) => {
            const partner = partners.find((p) => p.id === a.partnerId);
            const stBadge =
              a.settlementStatus === "Paid"
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : a.settlementStatus === "Partial"
                ? "bg-amber-100 text-amber-800 border-amber-200"
                : "bg-rose-100 text-rose-800 border-rose-200";
            return `
              <div class="kh-lfd-card rounded-2xl p-4 space-y-3" data-testid="lfd-allotment-row-${esc(a.id)}">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <h4 class="text-sm font-extrabold text-slate-900">${esc(a.partnerName || "Partner")}</h4>
                      <span class="rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${stBadge}">${esc(a.settlementStatus)}</span>
                      <span class="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-800">${esc(a.cropSeason || "Kharif")} · ${esc(a.bataiLeaseMode || "50-50 Batai")}</span>
                    </div>
                    <div class="text-xs text-slate-600 mt-1">
                      ${partner?.mobileNumber ? `Mobile: <span class="font-mono font-semibold">${esc(partner.mobileNumber)}</span> · ` : ""}
                      Date: <span class="font-mono">${esc(formatDisplayDateDDMMYYYY(a.allotmentDate) || "-")}</span> · Plots: <span class="font-semibold text-slate-800">${esc(a.allottedPlotSummary || `${(a.allottedPlotIds || []).length} Plot(s)`)}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" data-lfd-edit-allotment="${esc(a.id)}" class="h-8 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold text-blue-700 inline-flex items-center gap-1 cursor-pointer">${iconHtml("pencil", "h-3.5 w-3.5")}<span>Edit</span></button>
                    <button type="button" data-lfd-delete-allotment="${esc(a.id)}" class="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 inline-flex items-center cursor-pointer">${iconHtml("trash-2", "h-3.5 w-3.5")}</button>
                  </div>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">TOTAL LAND</div><div class="font-mono font-extrabold text-slate-900 mt-0.5">${roundMoney2(a.totalKatha)}K · ${roundMoney2(a.totalDecimal)}D</div></div>
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">TOTAL VALUE</div><div class="font-mono font-extrabold text-slate-900 mt-0.5">₹${formatINR(a.totalLandValue)}</div></div>
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">PAID + ADJ</div><div class="font-mono font-extrabold text-emerald-700 mt-0.5">₹${formatINR(a.netSettled)}</div></div>
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">BALANCE DUE</div><div class="font-mono font-extrabold text-rose-700 mt-0.5">₹${formatINR(a.balanceAmount)}</div></div>
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">HARVEST GROSS</div><div class="font-mono font-bold text-slate-800 mt-0.5">₹${formatINR(a.harvestGross)}</div></div>
                  <div class="kh-lfd-subcard rounded-xl px-3 py-2"><div class="text-[10px] font-bold text-slate-500">OWNER SHARE</div><div class="font-mono font-extrabold text-indigo-700 mt-0.5">₹${formatINR(a.ownerNetShare)}</div></div>
                </div>
                ${a.notes ? `<div class="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">Notes: ${esc(a.notes)}</div>` : ""}
              </div>`;
          })
          .join("")}
      </div>`;
  }

  if (sub === "plots") {
    const filteredPlots = plots.filter((p) => {
      const isAllotted = allottedPartnerMap.has(p.id) || p.status === "Allotted";
      if (filterVal === "status:available" && isAllotted) return false;
      if (filterVal === "status:allotted" && !isAllotted) return false;
      if (filterVal.startsWith("partner:")) {
        const pObj = partners.find((pt) => pt.id === filterVal.slice(8));
        if (pObj && allottedPartnerMap.get(p.id) !== pObj.partnerName) return false;
      }
      return matchesQuery([p.placeMauza, p.khataNo, p.keshraNo, p.originalOwner, p.jamabandiNo, p.mutationStatus, allottedPartnerMap.get(p.id)]);
    });
    if (filteredPlots.length === 0) {
      return `<div class="kh-lfd-card rounded-2xl p-8 text-center text-xs text-slate-500">No entered plots match your filter. Use <strong>"+ Add Land / Plot"</strong> to enter plot records.</div>`;
    }
    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        ${filteredPlots
          .map((p) => {
            const partnerName = allottedPartnerMap.get(p.id) || "";
            const isAllotted = Boolean(partnerName) || p.status === "Allotted";
            const totalVal = computeLandPlotTotalValue(p.katha, p.ratePerKatha, p.plotTotalValue);
            const docLinks = [
              { label: "Kewala", url: p.kewalaLink },
              { label: "Khatiyan", url: p.khatiyanLink },
              { label: "Malguzari", url: p.malguzariLink },
              { label: "Plot Map", url: p.plotMapLink },
            ].filter((dl) => String(dl.url || "").trim());
            return `
              <div class="kh-lfd-card rounded-2xl p-4 space-y-2.5" data-testid="lfd-plot-row-${esc(p.id)}">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <h4 class="text-sm font-extrabold text-slate-900">${esc(p.placeMauza || "Unnamed Mauza")}</h4>
                      <span class="rounded-md px-2 py-0.5 text-[10px] font-extrabold ${isAllotted ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}">${isAllotted ? (partnerName ? `Allotted: ${esc(partnerName)}` : "Allotted") : "Available"}</span>
                    </div>
                    <div class="text-xs text-slate-600 mt-0.5">Original Owner: <span class="font-bold text-slate-900">${esc(p.originalOwner || "-")}</span></div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" data-lfd-edit-plot="${esc(p.id)}" class="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer">${iconHtml("pencil", "h-3.5 w-3.5")}<span>Edit</span></button>
                    <button type="button" data-lfd-delete-plot="${esc(p.id)}" class="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 inline-flex items-center cursor-pointer">${iconHtml("trash-2", "h-3.5 w-3.5")}</button>
                  </div>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div class="kh-lfd-subcard rounded-lg px-2.5 py-1.5"><span class="text-slate-500 block">Khata / Keshra</span><span class="font-mono font-bold text-slate-900">${esc(p.khataNo || "-")} / ${esc(p.keshraNo || "-")}</span></div>
                  <div class="kh-lfd-subcard rounded-lg px-2.5 py-1.5"><span class="text-slate-500 block">Area (Katha/Dec)</span><span class="font-mono font-bold text-slate-900">${roundMoney2(p.katha)}K · ${roundMoney2(Number(p.surveyDecimal) > 0 ? p.surveyDecimal : p.originalDecimal)}D</span></div>
                  <div class="kh-lfd-subcard rounded-lg px-2.5 py-1.5"><span class="text-slate-500 block">Rate / Katha</span><span class="font-mono font-bold text-slate-900">₹${formatINR(p.ratePerKatha)}</span></div>
                  <div class="kh-lfd-subcard rounded-lg px-2.5 py-1.5"><span class="text-slate-500 block">Total Value</span><span class="font-mono font-extrabold text-emerald-700">₹${formatINR(totalVal)}</span></div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-1">
                  <span>Mutation: <strong class="text-slate-800">${esc(p.mutationStatus || "-")}</strong> · Jamabandi: <strong class="font-mono text-slate-800">${esc(p.jamabandiNo || "-")}</strong> · Rasid Yr: <strong class="font-mono text-slate-800">${esc(p.lastMalguzariYear || "-")}</strong></span>
                  ${docLinks.length ? `<div class="flex flex-wrap gap-1.5">${docLinks.map((dl) => `<a href="${esc(dl.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100">${iconHtml("external-link", "h-3 w-3")}<span>${esc(dl.label)}</span></a>`).join("")}</div>` : ""}
                </div>
              </div>`;
          })
          .join("")}
      </div>`;
  }

  if (sub === "owner") {
    const ownerGroups = new Map();
    for (const p of plots) {
      const ownerName = String(p.originalOwner || "Unknown Owner").trim() || "Unknown Owner";
      if (!matchesQuery([ownerName, p.placeMauza, p.khataNo, p.keshraNo, allottedPartnerMap.get(p.id)])) continue;
      if (!ownerGroups.has(ownerName)) ownerGroups.set(ownerName, []);
      ownerGroups.get(ownerName).push(p);
    }
    if (ownerGroups.size === 0) {
      return `<div class="kh-lfd-card rounded-2xl p-8 text-center text-xs text-slate-500">No Original Land Owner records match your search.</div>`;
    }
    return `
      <div class="space-y-3">
        ${Array.from(ownerGroups.entries())
          .map(([ownerName, ownerPlots]) => {
            const totalK = roundMoney2(ownerPlots.reduce((s, p) => s + Math.max(0, Number(p.katha) || 0), 0));
            const totalD = roundMoney2(ownerPlots.reduce((s, p) => s + Math.max(0, Number(p.surveyDecimal) > 0 ? Number(p.surveyDecimal) : Number(p.originalDecimal) || 0), 0));
            const totalV = roundMoney2(ownerPlots.reduce((s, p) => s + computeLandPlotTotalValue(p.katha, p.ratePerKatha, p.plotTotalValue), 0));
            return `
              <div class="kh-lfd-card rounded-2xl p-4 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div>
                    <h4 class="text-sm font-extrabold text-slate-900">${esc(ownerName)}</h4>
                    <div class="text-[11px] text-slate-500">${ownerPlots.length} Plot${ownerPlots.length === 1 ? "" : "s"} · ${totalK} Katha · ${totalD} Decimal</div>
                  </div>
                  <div class="text-right font-mono">
                    <div class="text-xs font-extrabold text-emerald-700">₹${formatINR(totalV)}</div>
                    <div class="text-[10px] text-slate-500">Total Registry Valuation</div>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  ${ownerPlots
                    .map((p) => {
                      const partnerName = allottedPartnerMap.get(p.id);
                      return `<div class="kh-lfd-subcard rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <div class="font-bold text-slate-900 truncate">${esc(p.placeMauza)}</div>
                          <div class="text-[11px] font-mono text-slate-500">Kh ${esc(p.khataNo || "-")} · Ke ${esc(p.keshraNo || "-")} · ${roundMoney2(p.katha)}K</div>
                        </div>
                        <span class="rounded px-2 py-0.5 text-[10px] font-bold shrink-0 ${partnerName ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}">${partnerName ? esc(partnerName) : "Available"}</span>
                      </div>`;
                    })
                    .join("")}
                </div>
              </div>`;
          })
          .join("")}
      </div>`;
  }

  const settlementRows = allotments.filter((a) => {
    if (filterVal.startsWith("status:") && a.settlementStatus.toLowerCase() !== filterVal.slice(7)) return false;
    if (filterVal.startsWith("partner:") && a.partnerId !== filterVal.slice(8)) return false;
    return matchesQuery([a.partnerName, a.allottedPlotSummary, a.settlementStatus, a.notes]);
  });
  if (settlementRows.length === 0) {
    return `<div class="kh-lfd-card rounded-2xl p-8 text-center text-xs text-slate-500">No settlement entries match the selected filter.</div>`;
  }
  return `
    <div class="kh-lfd-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <tr>
              <th class="px-4 py-3">Partner</th>
              <th class="px-4 py-3">Plots &amp; Area</th>
              <th class="px-4 py-3 text-right">Land Value</th>
              <th class="px-4 py-3 text-right">Paid</th>
              <th class="px-4 py-3 text-right">Adjusted</th>
              <th class="px-4 py-3 text-right">Balance</th>
              <th class="px-4 py-3 text-center">Status</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            ${settlementRows
              .map((a) => {
                const stCls =
                  a.settlementStatus === "Paid"
                    ? "bg-emerald-100 text-emerald-800"
                    : a.settlementStatus === "Partial"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800";
                return `
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3 font-bold text-slate-900">${esc(a.partnerName)}<div class="text-[10px] font-mono text-slate-500">${esc(formatDisplayDateDDMMYYYY(a.allotmentDate) || "-")}</div></td>
                    <td class="px-4 py-3 text-slate-700 max-w-xs truncate" title="${esc(a.allottedPlotSummary)}">${esc(a.allottedPlotSummary || "-")} <span class="font-mono font-bold text-slate-900">(${roundMoney2(a.totalKatha)}K)</span></td>
                    <td class="px-4 py-3 text-right font-mono font-bold text-slate-900">₹${formatINR(a.totalLandValue)}</td>
                    <td class="px-4 py-3 text-right font-mono text-emerald-700">₹${formatINR(a.totalPaid)}</td>
                    <td class="px-4 py-3 text-right font-mono text-sky-700">₹${formatINR(a.totalAdjusted)}</td>
                    <td class="px-4 py-3 text-right font-mono font-extrabold text-rose-700">₹${formatINR(a.balanceAmount)}</td>
                    <td class="px-4 py-3 text-center"><span class="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${stCls}">${esc(a.settlementStatus)}</span></td>
                    <td class="px-4 py-3 text-right"><button type="button" data-lfd-edit-allotment="${esc(a.id)}" class="rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-700 cursor-pointer">Update</button></td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>`;
}

function renderLandRecordsTabHtml() {
  const lfd = state.landFd;
  const plots = lfd.plots || [];
  const partners = lfd.partners || [];
  const allotments = lfd.allotments || [];
  const summary = computeLandRegistryDashboardSummary(plots, partners, allotments);
  const activeForm = lfd.activeForm || "";
  const pd = lfd.plotDraft || createDefaultPlotDraft();
  const prd = lfd.partnerDraft || createDefaultPartnerDraft();
  const ad = lfd.allotmentDraft || createDefaultAllotmentDraft();
  const autoPlotTotal = computeLandPlotTotalValue(pd.katha, pd.ratePerKatha, pd.customTotalOverride ? pd.plotTotalValue : null);
  const ledgerTabs = [
    { id: "partner", label: "Partner-Wise" },
    { id: "plots", label: "Land-Wise / All Plots" },
    { id: "owner", label: "Original Owner-Wise" },
    { id: "settlement", label: "Paid / Not Paid-Wise" },
  ];
  let formHtml = "";
  if (activeForm === "addPlot") {
    formHtml = `
      <form id="kh-lfd-plot-form" data-testid="lfd-form-add-plot" class="kh-lfd-card rounded-2xl p-5 space-y-5 border-2 border-emerald-500/40">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900">${lfd.editingPlotId ? "Edit Land / Plot Record" : "Add Master Land / Plot Record (One-Time Entry)"}</h3>
            <p class="text-xs text-slate-500">Saved directly to structured columns in Google Sheet <span class="font-mono font-bold text-slate-700">Land_Plots</span></p>
          </div>
          <button type="button" data-lfd-action="cancel-form" class="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Close Form</button>
        </div>
        <div class="space-y-3">
          <div class="text-xs font-extrabold uppercase tracking-wider text-emerald-700">Section 1 — Plot Identity, Original Owner, Area &amp; Standard Rate</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div><label for="kh-lfd-plot-owner" class="block font-bold text-slate-700 mb-1">Original Land Owner (Registered Name) *</label><input id="kh-lfd-plot-owner" type="text" required value="${esc(pd.originalOwner)}" placeholder="e.g. Ram Prasad Singh" class="w-full h-10 rounded-xl px-3 text-sm" /></div>
            <div><label for="kh-lfd-plot-place" class="block font-bold text-slate-700 mb-1">Place / Mauza / Field Name *</label><input id="kh-lfd-plot-place" type="text" required value="${esc(pd.placeMauza)}" placeholder="e.g. Barbigha / Mauza North" class="w-full h-10 rounded-xl px-3 text-sm" /></div>
            <div><label for="kh-lfd-plot-khata" class="block font-bold text-slate-700 mb-1">Khata No. *</label><input id="kh-lfd-plot-khata" type="text" required value="${esc(pd.khataNo)}" placeholder="e.g. 102" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-keshra" class="block font-bold text-slate-700 mb-1">Keshra No. (Plot No.) *</label><input id="kh-lfd-plot-keshra" type="text" required value="${esc(pd.keshraNo)}" placeholder="e.g. 450" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-katha" class="block font-bold text-slate-700 mb-1">Katha (Khataha) *</label><input id="kh-lfd-plot-katha" type="number" step="any" min="0" required value="${esc(pd.katha)}" placeholder="e.g. 4.5" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-rate" class="block font-bold text-slate-700 mb-1">Rate per Katha (₹) *</label><input id="kh-lfd-plot-rate" type="number" step="any" min="0" required value="${esc(pd.ratePerKatha)}" placeholder="e.g. 250000" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-total" class="block font-bold text-slate-700 mb-1">Plot Total Value (Katha × Rate)</label><input id="kh-lfd-plot-total" type="number" step="any" min="0" value="${autoPlotTotal > 0 ? autoPlotTotal : esc(pd.plotTotalValue)}" placeholder="Auto-calculated or custom ₹" class="w-full h-10 rounded-xl px-3 text-sm font-mono font-bold" /></div>
            <div><label for="kh-lfd-plot-orig-dec" class="block font-bold text-slate-700 mb-1">Decimal (Original Area)</label><input id="kh-lfd-plot-orig-dec" type="number" step="any" min="0" value="${esc(pd.originalDecimal)}" placeholder="e.g. 14.5" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-surv-dec" class="block font-bold text-slate-700 mb-1">New Decimal After Survey</label><input id="kh-lfd-plot-surv-dec" type="number" step="any" min="0" value="${esc(pd.surveyDecimal)}" placeholder="e.g. 14.2" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
          </div>
        </div>
        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="text-xs font-extrabold uppercase tracking-wider text-blue-700">Section 2 — Dakhil-Kharij (Mutation), Malguzari Tax &amp; Document Vault</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label for="kh-lfd-plot-mutation" class="block font-bold text-slate-700 mb-1">Dakhil-Kharij (Mutation) Status</label>
              <select id="kh-lfd-plot-mutation" class="w-full h-10 rounded-xl px-3 text-sm">
                ${["Completed (Mutated in Jamabandi)", "Pending", "Applied / Under Verification", "Objection / Disputed", "Not Required"]
                  .map((opt) => `<option value="${esc(opt)}" ${pd.mutationStatus === opt ? "selected" : ""}>${esc(opt)}</option>`)
                  .join("")}
              </select>
            </div>
            <div><label for="kh-lfd-plot-jamabandi" class="block font-bold text-slate-700 mb-1">Jamabandi / Register-II No.</label><input id="kh-lfd-plot-jamabandi" type="text" value="${esc(pd.jamabandiNo)}" placeholder="e.g. JB-204 / Vol-II" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-plot-malguzari-year" class="block font-bold text-slate-700 mb-1">Last Paid Malguzari Rasid Year</label><input id="kh-lfd-plot-malguzari-year" type="text" value="${esc(pd.lastMalguzariYear)}" placeholder="e.g. 2025-26" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div class="sm:col-span-3"><label for="kh-lfd-plot-notes" class="block font-bold text-slate-700 mb-1">Plot Notes / Boundary Remarks</label><textarea id="kh-lfd-plot-notes" rows="2" placeholder="Chauhaddi (North/South/East/West) or remarks..." class="w-full rounded-xl px-3 py-2 text-sm resize-none">${esc(pd.plotNotes)}</textarea></div>
            <div class="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div><label for="kh-lfd-plot-kewala" class="block font-bold text-slate-700 mb-1">Kewala / Sale Deed Doc Link</label><input id="kh-lfd-plot-kewala" type="url" value="${esc(pd.kewalaLink)}" placeholder="https://drive.google.com/..." class="w-full h-10 rounded-xl px-3 text-xs font-mono" /></div>
              <div><label for="kh-lfd-plot-khatiyan" class="block font-bold text-slate-700 mb-1">Khatiyan / Register-II Link</label><input id="kh-lfd-plot-khatiyan" type="url" value="${esc(pd.khatiyanLink)}" placeholder="https://drive.google.com/..." class="w-full h-10 rounded-xl px-3 text-xs font-mono" /></div>
              <div><label for="kh-lfd-plot-malguzari-link" class="block font-bold text-slate-700 mb-1">Malguzari Rasid / LPC Link</label><input id="kh-lfd-plot-malguzari-link" type="url" value="${esc(pd.malguzariLink)}" placeholder="https://drive.google.com/..." class="w-full h-10 rounded-xl px-3 text-xs font-mono" /></div>
              <div><label for="kh-lfd-plot-map-link" class="block font-bold text-slate-700 mb-1">Plot Map / Boundary Sketch Link</label><input id="kh-lfd-plot-map-link" type="url" value="${esc(pd.plotMapLink)}" placeholder="https://drive.google.com/..." class="w-full h-10 rounded-xl px-3 text-xs font-mono" /></div>
            </div>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
          <button type="button" data-lfd-action="cancel-form" class="h-10 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="submit" ${lfd.saving ? "disabled" : ""} data-testid="lfd-save-plot-btn" class="h-10 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer">
            ${iconHtml("save", "h-4 w-4")}
            <span>${lfd.saving ? "Saving..." : "Save Land Plot to Registry"}</span>
          </button>
        </div>
      </form>`;
  } else if (activeForm === "partners") {
    formHtml = `
      <div data-testid="lfd-form-partners" class="kh-lfd-card rounded-2xl p-5 space-y-5 border-2 border-orange-400/50">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Manage Farming Partners — Save Once, Allot Any Number of Plots</h3>
            <p class="text-xs text-slate-500">Saved directly in Google Sheet <span class="font-mono font-bold text-slate-700">Farming_Partners</span></p>
          </div>
          <button type="button" data-lfd-action="cancel-form" class="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Close Form</button>
        </div>
        <form id="kh-lfd-partner-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div><label for="kh-lfd-partner-name" class="block font-bold text-slate-700 mb-1">Partner Name (Farmer) *</label><input id="kh-lfd-partner-name" type="text" required value="${esc(prd.partnerName)}" placeholder="e.g. Suresh Mahto" class="w-full h-10 rounded-xl px-3 text-sm" /></div>
          <div><label for="kh-lfd-partner-aadhaar" class="block font-bold text-slate-700 mb-1">Aadhaar Number (XXXX-XXXX-XXXX)</label><input id="kh-lfd-partner-aadhaar" type="text" value="${esc(prd.aadhaarNumber)}" placeholder="XXXX-XXXX-XXXX" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
          <div><label for="kh-lfd-partner-mobile" class="block font-bold text-slate-700 mb-1">Mobile Number (+91, 10-digit)</label><input id="kh-lfd-partner-mobile" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" data-kh-phone-input="true" value="${esc(formatIndianPhoneDisplay(prd.mobileNumber))}" placeholder="+91 9876543210" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
          <div class="sm:col-span-2"><label for="kh-lfd-partner-address" class="block font-bold text-slate-700 mb-1">Complete Address (Village, Post, PS, District)</label><input id="kh-lfd-partner-address" type="text" value="${esc(prd.completeAddress)}" placeholder="Village, Post, PS, District" class="w-full h-10 rounded-xl px-3 text-sm" /></div>
          <div><label for="kh-lfd-partner-notes" class="block font-bold text-slate-700 mb-1">Notes (Optional)</label><input id="kh-lfd-partner-notes" type="text" value="${esc(prd.notes)}" placeholder="Optional remarks" class="w-full h-10 rounded-xl px-3 text-sm" /></div>
          <div class="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2.5 pt-1">
            ${lfd.editingPartnerId ? `<button type="button" data-lfd-action="reset-partner-edit" class="h-10 px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer">Cancel Edit</button>` : ""}
            <button type="submit" ${lfd.saving ? "disabled" : ""} data-testid="lfd-save-partner-btn" class="h-10 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-2 shadow-md shadow-orange-500/25 cursor-pointer">
              ${iconHtml("user-plus", "h-4 w-4")}
              <span>${lfd.saving ? "Saving..." : lfd.editingPartnerId ? "Update Farming Partner" : "Save Farming Partner"}</span>
            </button>
          </div>
        </form>
        <div class="space-y-2 pt-2 border-t border-slate-200" data-testid="lfd-partners-list">
          <div class="text-xs font-extrabold text-slate-700">Saved Farming Partners (${partners.length})</div>
          ${
            partners.length
              ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  ${partners
                    .map((pt) => {
                      const ptAllotCount = allotments.filter((a) => a.partnerId === pt.id).length;
                      return `
                        <div class="kh-lfd-subcard rounded-xl p-3 flex items-start justify-between gap-3">
                          <div class="min-w-0">
                            <div class="flex items-center gap-2">
                              <span class="text-xs font-extrabold text-slate-900">${esc(pt.partnerName)}</span>
                              <span class="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">${ptAllotCount} Allotment${ptAllotCount === 1 ? "" : "s"}</span>
                            </div>
                            <div class="text-[11px] font-mono text-slate-600 mt-0.5">${esc(pt.mobileNumber || "No Mobile")} · Aadhaar: ${esc(pt.aadhaarNumber || "-")}</div>
                            <div class="text-[11px] text-slate-600 truncate">${esc(pt.completeAddress || "No address saved")}</div>
                            ${pt.notes ? `<div class="text-[10px] text-slate-500 mt-0.5">${esc(pt.notes)}</div>` : ""}
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-lfd-edit-partner="${esc(pt.id)}" class="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">Edit</button>
                            <button type="button" data-lfd-delete-partner="${esc(pt.id)}" class="h-7 px-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer">${iconHtml("trash-2", "h-3.5 w-3.5")}</button>
                          </div>
                        </div>`;
                    })
                    .join("")}
                </div>`
              : `<p class="text-xs text-slate-500 py-3">No farming partners saved yet. Add a partner above.</p>`
          }
        </div>
      </div>`;
  } else if (activeForm === "allotLand") {
    const suggestedShare = computeSuggestedOwnerCropShare(ad.harvestGross, ad.inputCost, ad.bataiLeaseMode);
    const displayedOwnerShare = ad.ownerNetShareManual ? ad.ownerNetShare : (ad.harvestGross || ad.inputCost ? suggestedShare : ad.ownerNetShare);
    formHtml = `
      <form id="kh-lfd-allotment-form" data-testid="lfd-form-allot-land" class="kh-lfd-card rounded-2xl p-5 space-y-5 border-2 border-blue-500/45">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900">${lfd.editingAllotmentId ? "Edit Land Allotment & Settlement" : "Allot Land to Partner — Multi-Plot Selection & Total-Land Calculation"}</h3>
            <p class="text-xs text-slate-500">Saved in Google Sheet <span class="font-mono font-bold text-slate-700">Land_Allotments</span> and auto-updates <span class="font-mono font-bold text-slate-700">Land_Plots</span> status</p>
          </div>
          <button type="button" data-lfd-action="cancel-form" class="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Close Form</button>
        </div>
        <div class="space-y-2.5">
          <div class="text-xs font-extrabold uppercase tracking-wider text-blue-700">Step 1 — Select Farming Partner</div>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <select id="kh-lfd-allot-partner" required class="flex-1 h-10 rounded-xl px-3 text-sm font-semibold">
              <option value="">Choose Partner *</option>
              ${partners
                .map((pt) => `<option value="${esc(pt.id)}" ${ad.partnerId === pt.id ? "selected" : ""}>${esc(pt.partnerName)}${pt.mobileNumber ? ` — ${esc(pt.mobileNumber)}` : ""}${pt.completeAddress ? ` (${esc(pt.completeAddress)})` : ""}</option>`)
                .join("")}
            </select>
            <button type="button" data-lfd-form="partners" class="h-10 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer">
              ${iconHtml("users", "h-4 w-4")}
              <span>+ Add New Partner</span>
            </button>
          </div>
        </div>
        <div class="space-y-2.5 pt-2 border-t border-slate-200">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-extrabold uppercase tracking-wider text-blue-700">Step 2 — Select One or More Entered Plots to Allot</div>
            <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <input id="kh-lfd-allot-plot-search" type="text" value="${esc(ad.plotSearch)}" placeholder="Filter plots..." class="h-9 flex-1 sm:w-52 rounded-xl px-3 text-xs" />
              <select id="kh-lfd-allot-plot-status" class="h-9 rounded-xl px-3 text-xs font-semibold">
                <option value="all" ${ad.plotStatusFilter === "all" ? "selected" : ""}>All Plots</option>
                <option value="available" ${ad.plotStatusFilter === "available" ? "selected" : ""}>Available Only</option>
                <option value="allotted" ${ad.plotStatusFilter === "allotted" ? "selected" : ""}>Allotted Only</option>
              </select>
            </div>
          </div>
          <div id="kh-lfd-allot-plot-picker" class="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
            ${renderAllotmentPlotPickerHtml()}
          </div>
        </div>
        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="text-xs font-extrabold uppercase tracking-wider text-blue-700">Step 3 — Live Calculation From Total Allotted Land</div>
          <div id="kh-lfd-allot-live-badges">${renderAllotmentLiveBadgesHtml()}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
            <div>
              <label for="kh-lfd-allot-rate-mode" class="block font-bold text-slate-700 mb-1">Rate Mode</label>
              <select id="kh-lfd-allot-rate-mode" class="w-full h-10 rounded-xl px-3 text-xs font-semibold">
                ${["Use Each Plot's Saved Rate", "Custom Flat Rate per Katha", "Custom Lump Sum Land Value"]
                  .map((rm) => `<option value="${esc(rm)}" ${ad.rateMode === rm ? "selected" : ""}>${esc(rm)}</option>`)
                  .join("")}
              </select>
            </div>
            ${
              ad.rateMode === "Custom Flat Rate per Katha"
                ? `<div><label for="kh-lfd-allot-custom-rate" class="block font-bold text-slate-700 mb-1">Custom Rate per Katha (₹)</label><input id="kh-lfd-allot-custom-rate" type="number" step="any" min="0" value="${esc(ad.customRatePerKatha)}" placeholder="e.g. 220000" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>`
                : ad.rateMode === "Custom Lump Sum Land Value"
                ? `<div><label for="kh-lfd-allot-custom-total" class="block font-bold text-slate-700 mb-1">Custom Total Land Value (₹)</label><input id="kh-lfd-allot-custom-total" type="number" step="any" min="0" value="${esc(ad.customTotalLandValue)}" placeholder="e.g. 1500000" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>`
                : ""
            }
            <div><label for="kh-lfd-allot-paid" class="block font-bold text-slate-700 mb-1">Total Paid by Partner (₹)</label><input id="kh-lfd-allot-paid" type="number" step="any" min="0" value="${esc(ad.totalPaid)}" placeholder="0" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-allot-adjusted" class="block font-bold text-slate-700 mb-1">Total Adjusted Amount (₹)</label><input id="kh-lfd-allot-adjusted" type="number" step="any" min="0" value="${esc(ad.totalAdjusted)}" placeholder="0" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-allot-date" class="block font-bold text-slate-700 mb-1">Payment / Allotment Date</label><input id="kh-lfd-allot-date" type="date" value="${esc(ad.allotmentDate || getISTDateString())}" class="w-full h-10 rounded-xl px-3 text-xs font-mono" /></div>
            <div>
              <label for="kh-lfd-allot-season" class="block font-bold text-slate-700 mb-1">Crop Season</label>
              <select id="kh-lfd-allot-season" class="w-full h-10 rounded-xl px-3 text-xs font-semibold">
                ${["Kharif (Paddy / Dhan)", "Rabi (Wheat / Gehu)", "Zaid (Summer / Vegetables)", "Annual / Multi-Season"]
                  .map((cs) => `<option value="${esc(cs)}" ${ad.cropSeason === cs ? "selected" : ""}>${esc(cs)}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label for="kh-lfd-allot-batai" class="block font-bold text-slate-700 mb-1">Batai / Lease Mode</label>
              <select id="kh-lfd-allot-batai" class="w-full h-10 rounded-xl px-3 text-xs font-semibold">
                ${["50-50 Batai (Half Share)", "Fixed Cash Lease (Thika)", "60-40 Crop Share", "One-Third Owner Share"]
                  .map((bm) => `<option value="${esc(bm)}" ${ad.bataiLeaseMode === bm ? "selected" : ""}>${esc(bm)}</option>`)
                  .join("")}
              </select>
            </div>
            <div><label for="kh-lfd-allot-harvest" class="block font-bold text-slate-700 mb-1">Combined Harvest Gross (₹)</label><input id="kh-lfd-allot-harvest" type="number" step="any" min="0" value="${esc(ad.harvestGross)}" placeholder="0" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-allot-input-cost" class="block font-bold text-slate-700 mb-1">Combined Input Cost (₹)</label><input id="kh-lfd-allot-input-cost" type="number" step="any" min="0" value="${esc(ad.inputCost)}" placeholder="0" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-lfd-allot-owner-share" class="block font-bold text-slate-700 mb-1">Owner Net Crop Share (₹)</label><input id="kh-lfd-allot-owner-share" type="number" step="any" min="0" value="${esc(displayedOwnerShare)}" placeholder="0" class="w-full h-10 rounded-xl px-3 text-sm font-mono font-bold" /></div>
            <div class="sm:col-span-2 lg:col-span-3"><label for="kh-lfd-allot-notes" class="block font-bold text-slate-700 mb-1">Settlement / Allotment Notes</label><input id="kh-lfd-allot-notes" type="text" value="${esc(ad.notes)}" placeholder="Remarks on Batai split, advance adjustment, crop share..." class="w-full h-10 rounded-xl px-3 text-sm" /></div>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
          <button type="button" data-lfd-action="cancel-form" class="h-10 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="submit" ${lfd.saving ? "disabled" : ""} data-testid="lfd-save-allotment-btn" class="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-2 shadow-md shadow-blue-600/25 cursor-pointer">
            ${iconHtml("check-circle-2", "h-4 w-4")}
            <span>${lfd.saving ? "Saving..." : "Save Land Allotment & Total Calculations"}</span>
          </button>
        </div>
      </form>`;
  }
  return `
    <div class="space-y-5" data-testid="lfd-panel-land">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900">Land Records (Khyat / Khet), Partners &amp; Allotment Ledger</h3>
          <p class="text-xs text-slate-600">Master land registry, farming partners, multi-plot allotments, and crop/settlement tracking</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-lfd-form="addPlot" data-testid="lfd-btn-add-plot" class="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer ${activeForm === "addPlot" ? "ring-2 ring-emerald-400" : ""}">
            ${iconHtml("map-pin", "h-4 w-4")}
            <span>+ Add Land / Plot</span>
          </button>
          <button type="button" data-lfd-form="partners" data-testid="lfd-btn-partners" class="h-10 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer ${activeForm === "partners" ? "ring-2 ring-orange-300" : ""}">
            ${iconHtml("users", "h-4 w-4")}
            <span>Partners (${partners.length})</span>
          </button>
          <button type="button" data-lfd-form="allotLand" data-testid="lfd-btn-allot-land" class="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer ${activeForm === "allotLand" ? "ring-2 ring-blue-300" : ""}">
            ${iconHtml("git-merge", "h-4 w-4")}
            <span>Allot Land to Partner</span>
          </button>
        </div>
      </div>
      ${formHtml}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" data-testid="lfd-land-summary-cards">
        <div class="kh-lfd-card rounded-2xl p-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">TOTAL ENTERED PLOTS</div>
          <div class="text-2xl font-extrabold font-mono text-slate-900 mt-1">${summary.totalPlots}</div>
          <div class="text-xs font-semibold text-slate-600 mt-1">Allotted: <span class="text-amber-700 font-bold">${summary.allottedPlotCount}</span> · Available: <span class="text-emerald-700 font-bold">${summary.availablePlotCount}</span></div>
        </div>
        <div class="kh-lfd-card rounded-2xl p-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">TOTAL LAND &amp; VALUE</div>
          <div class="text-xl font-extrabold font-mono text-emerald-700 mt-1">₹${formatINR(summary.totalLandValue)}</div>
          <div class="text-xs font-mono font-semibold text-slate-600 mt-1">${summary.totalKatha} Katha · ${summary.totalDecimal} Dec</div>
        </div>
        <div class="kh-lfd-card rounded-2xl p-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">FARMING PARTNERS</div>
          <div class="text-lg font-extrabold font-mono text-slate-900 mt-1">Active: ${summary.activePartnersCount} / Saved: ${summary.savedPartnersCount}</div>
          <div class="text-xs font-semibold text-slate-600 mt-1">Paid: <span class="text-emerald-700">${summary.paidCount}</span> · Partial: <span class="text-amber-700">${summary.partialCount}</span> · Unpaid: <span class="text-rose-700">${summary.unpaidCount}</span></div>
        </div>
        <div class="kh-lfd-card rounded-2xl p-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">ALLOTTED SETTLEMENT</div>
          <div class="text-xl font-extrabold font-mono text-blue-700 mt-1">₹${formatINR(summary.totalSettled)}</div>
          <div class="text-xs font-mono font-semibold text-rose-700 mt-1">Pending Bal: ₹${formatINR(summary.totalPendingBalance)}</div>
        </div>
      </div>
      <div class="space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Land ledger views">
            ${ledgerTabs
              .map((st) => {
                const isSel = (lfd.ledgerSubTab || "partner") === st.id;
                return `<button type="button" role="tab" aria-selected="${isSel}" data-lfd-subtab="${st.id}" data-testid="lfd-subtab-${st.id}" class="h-9 px-3.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${isSel ? "kh-lfd-tab-active" : "kh-lfd-tab-idle"}">${st.label}</button>`;
              })
              .join("")}
          </div>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input id="kh-lfd-ledger-search" type="text" value="${esc(lfd.ledgerSearch)}" placeholder="Search Place, Khata, Keshra, Owner, Partner..." class="h-9 sm:w-72 rounded-xl px-3 text-xs" />
            <select id="kh-lfd-ledger-filter" class="h-9 rounded-xl px-3 text-xs font-semibold">
              <option value="all" ${lfd.ledgerFilter === "all" ? "selected" : ""}>All Partners &amp; Plots</option>
              <option value="status:available" ${lfd.ledgerFilter === "status:available" ? "selected" : ""}>Status: Available Plots</option>
              <option value="status:allotted" ${lfd.ledgerFilter === "status:allotted" ? "selected" : ""}>Status: Allotted Plots</option>
              <option value="status:paid" ${lfd.ledgerFilter === "status:paid" ? "selected" : ""}>Settlement: Paid</option>
              <option value="status:partial" ${lfd.ledgerFilter === "status:partial" ? "selected" : ""}>Settlement: Partial</option>
              <option value="status:unpaid" ${lfd.ledgerFilter === "status:unpaid" ? "selected" : ""}>Settlement: Unpaid</option>
              ${partners
                .map((pt) => `<option value="partner:${esc(pt.id)}" ${lfd.ledgerFilter === `partner:${pt.id}` ? "selected" : ""}>Partner: ${esc(pt.partnerName)}</option>`)
                .join("")}
            </select>
          </div>
        </div>
        <div id="kh-lfd-ledger-list-slot">${renderLandLedgerContentHtml()}</div>
      </div>
    </div>`;
}

function renderFixedDepositTabHtml(properties, bills) {
  const lfd = state.landFd;
  const fdEntries = lfd.fdPortfolio || [];
  const sub = lfd.fdSubTab || "calculator";
  const summary = computePlaceWisePortfolioSummary({ properties, bills, fdPortfolio: fdEntries });
  const placeOptions = Array.from(
    new Set([
      ...properties.map((p) => String(p.name || "").trim()).filter(Boolean),
      ...summary.places.map((pl) => pl.placeName).filter(Boolean),
      "General / Combined Pool",
    ])
  );
  const fdDraft = lfd.fdDraft || createDefaultFdDraft(placeOptions[0] || "General / Combined Pool");
  const calcMat = fdDraft.maturityManual && Number(fdDraft.projectedMaturity) > 0
    ? roundMoney2(fdDraft.projectedMaturity)
    : isSavingFdCategory(fdDraft.utilizationCategory)
    ? computeFdMaturityAmount(fdDraft.initialAmount, fdDraft.interestRate, fdDraft.tenureYears)
    : roundMoney2(fdDraft.initialAmount);

  let subContent = "";
  if (sub === "calculator") {
    const visiblePlaces = summary.places;
    subContent = `
      <div class="space-y-5" data-testid="fd-view-calculator">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" data-testid="fd-summary-cards">
          <div class="kh-lfd-card rounded-2xl p-4">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">TOTAL COLLECTED (ALL PLACES)</div>
            <div class="text-2xl font-extrabold font-mono text-slate-900 mt-1">₹${formatINR(summary.totalCollected)}</div>
            <div class="text-xs text-slate-500 mt-1">Auto-calculated from all rent collections</div>
          </div>
          <div class="kh-lfd-card rounded-2xl p-4">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">TOTAL IN SAVING / FUTURE FD</div>
            <div class="text-2xl font-extrabold font-mono text-emerald-700 mt-1">₹${formatINR(summary.totalSavingFd)}</div>
            <div class="text-xs font-mono font-semibold text-slate-600 mt-1">Projected Maturity: ₹${formatINR(summary.totalProjectedMaturity)}</div>
          </div>
          <div class="kh-lfd-card rounded-2xl p-4">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">USED FOR OTHER PURPOSES</div>
            <div class="text-2xl font-extrabold font-mono text-amber-700 mt-1">₹${formatINR(summary.totalOtherUsed)}</div>
            <div class="text-xs font-mono font-semibold text-slate-600 mt-1">Portfolio Entries: ${summary.totalEntriesCount}</div>
          </div>
          <div class="kh-lfd-card rounded-2xl p-4">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">REMAINING UNALLOCATED POOL</div>
            <div class="text-2xl font-extrabold font-mono ${summary.remainingPool >= 0 ? "text-blue-700" : "text-rose-700"} mt-1">₹${formatINR(summary.remainingPool)}</div>
            <div class="text-xs text-slate-500 mt-1">Collected minus Total Used</div>
          </div>
        </div>
        <div class="kh-lfd-card rounded-2xl p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-extrabold uppercase tracking-wider text-slate-700">PLACE-WISE COLLECTION, USED PURPOSE &amp; REMAINING BALANCE</div>
            <button type="button" data-lfd-action="toggle-show-all-places" class="h-8 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">${lfd.showAllPlaces ? "Scrollable Strip View" : "Show All Places"}</button>
          </div>
          <div class="${lfd.showAllPlaces ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" : "flex items-stretch gap-3 overflow-x-auto pb-1"}">
            ${
              visiblePlaces.length
                ? visiblePlaces
                    .map((pl) => `
                      <button type="button" data-fd-select-place="${esc(pl.placeName)}" class="${lfd.showAllPlaces ? "" : "min-w-[235px] shrink-0"} text-left rounded-xl border p-3 transition cursor-pointer ${fdDraft.sourcePlace === pl.placeName ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20" : "border-slate-200 bg-slate-50 hover:border-blue-300"}">
                        <div class="flex items-center justify-between gap-2 mb-2">
                          <span class="text-xs font-extrabold text-slate-900 truncate">${esc(pl.placeName)}</span>
                          <span class="rounded px-1.5 py-0.5 text-[10px] font-mono font-bold ${pl.available >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}">Avail ₹${formatINR(pl.available)}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                          <div><span class="block text-[9px] text-slate-500 font-sans">Collected</span><strong class="text-slate-900">₹${formatINR(pl.collected)}</strong></div>
                          <div><span class="block text-[9px] text-slate-500 font-sans">Saving/FD</span><strong class="text-emerald-700">₹${formatINR(pl.savingFd)}</strong></div>
                          <div><span class="block text-[9px] text-slate-500 font-sans">Other Use</span><strong class="text-amber-700">₹${formatINR(pl.otherUsed)}</strong></div>
                        </div>
                      </button>`)
                    .join("")
                : `<div class="text-xs text-slate-500 py-2">No places or rent collections found yet.</div>`
            }
          </div>
        </div>
        <form id="kh-fd-entry-form" data-testid="fd-entry-form" class="kh-lfd-card rounded-2xl p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h3 class="text-sm sm:text-base font-extrabold text-slate-900">${lfd.editingFdId ? "Edit Portfolio Usage / Saving (FD) Entry" : "Add Portfolio Usage / Saving (FD) Entry"}</h3>
              <p class="text-xs text-slate-500">Saved directly to dedicated columns in Google Sheet <span class="font-mono font-bold text-slate-700">FD_Portfolio</span></p>
            </div>
            ${lfd.editingFdId ? `<button type="button" data-lfd-action="reset-fd-edit" class="h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer">Cancel Edit</button>` : ""}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label for="kh-fd-source-place" class="block font-bold text-slate-700 mb-1">Source Place / Property *</label>
              <select id="kh-fd-source-place" required class="w-full h-10 rounded-xl px-3 text-sm font-semibold">
                ${placeOptions.map((po) => `<option value="${esc(po)}" ${fdDraft.sourcePlace === po ? "selected" : ""}>${esc(po)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="kh-fd-category" class="block font-bold text-slate-700 mb-1">Utilization Category *</label>
              <select id="kh-fd-category" required class="w-full h-10 rounded-xl px-3 text-sm font-semibold">
                <option value="Saving / Fixed Deposit (FD)" ${fdDraft.utilizationCategory === "Saving / Fixed Deposit (FD)" ? "selected" : ""}>Saving / Fixed Deposit (FD)</option>
                <option value="Other Used Purposes" ${fdDraft.utilizationCategory === "Other Used Purposes" ? "selected" : ""}>Other Used Purposes</option>
              </select>
            </div>
            <div><label for="kh-fd-purpose" class="block font-bold text-slate-700 mb-1">Used For What Purpose *</label><input id="kh-fd-purpose" type="text" required value="${esc(fdDraft.purpose)}" placeholder="e.g. Future Education FD, Property Purchase..." class="w-full h-10 rounded-xl px-3 text-sm" /></div>
            <div><label for="kh-fd-amount" class="block font-bold text-slate-700 mb-1">Total Initial Funding / Used Amount (₹) *</label><input id="kh-fd-amount" type="number" step="any" min="1" required value="${esc(fdDraft.initialAmount)}" placeholder="e.g. 500000" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-fd-start-date" class="block font-bold text-slate-700 mb-1">Usage / Start Date *</label><input id="kh-fd-start-date" type="date" required value="${esc(fdDraft.startDate || getISTDateString())}" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-fd-rate" class="block font-bold text-slate-700 mb-1">Interest Rate (% p.a.)</label><input id="kh-fd-rate" type="number" step="0.01" min="0" value="${esc(fdDraft.interestRate)}" placeholder="e.g. 7.1" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-fd-tenure" class="block font-bold text-slate-700 mb-1">Tenure (Years)</label><input id="kh-fd-tenure" type="number" step="0.5" min="0" value="${esc(fdDraft.tenureYears)}" placeholder="e.g. 5" class="w-full h-10 rounded-xl px-3 text-sm font-mono" /></div>
            <div><label for="kh-fd-maturity" class="block font-bold text-slate-700 mb-1">Projected Maturity Amount (₹)</label><input id="kh-fd-maturity" type="number" step="any" min="0" value="${calcMat > 0 ? calcMat : ""}" placeholder="Auto-calculated" class="w-full h-10 rounded-xl px-3 text-sm font-mono font-bold text-emerald-700" /></div>
            <div><label for="kh-fd-notes" class="block font-bold text-slate-700 mb-1">Notes</label><input id="kh-fd-notes" type="text" value="${esc(fdDraft.notes)}" placeholder="Bank name, FD receipt ref, or remarks..." class="w-full h-10 rounded-xl px-3 text-sm" /></div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div id="kh-fd-live-preview" class="text-xs font-mono text-slate-600">
              Est. Interest Gain: <strong class="text-emerald-700">₹${formatINR(Math.max(0, calcMat - (Number(fdDraft.initialAmount) || 0)))}</strong> · Projected Maturity: <strong class="text-slate-900">₹${formatINR(calcMat)}</strong>
            </div>
            <button type="submit" ${lfd.saving ? "disabled" : ""} data-testid="fd-save-entry-btn" class="h-10 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 kh-lfd-solid-text text-xs font-extrabold inline-flex items-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer">
              ${iconHtml("save", "h-4 w-4")}
              <span>${lfd.saving ? "Saving..." : lfd.editingFdId ? "Update Portfolio Entry" : "Save FD / Portfolio Entry"}</span>
            </button>
          </div>
        </form>
      </div>`;
  } else if (sub === "history") {
    const catFilter = lfd.historyCategoryFilter || "all";
    const placeFilter = lfd.historyPlaceFilter || "all";
    const filteredHistory = fdEntries.filter((e) => {
      const isFd = isSavingFdCategory(e.utilizationCategory);
      if (catFilter === "saving_fd" && !isFd) return false;
      if (catFilter === "other" && isFd) return false;
      if (placeFilter !== "all" && String(e.sourcePlace || "General") !== placeFilter) return false;
      return true;
    });
    subContent = `
      <div class="space-y-4" data-testid="fd-view-history">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            ${[
              ["all", "View: All Portfolio"],
              ["saving_fd", "Saving / Future Saving (FD)"],
              ["other", "Other Used Purposes"],
            ]
              .map(([k, lbl]) => `<button type="button" data-fd-filter-cat="${k}" class="h-9 px-3.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${catFilter === k ? "kh-lfd-tab-active" : "kh-lfd-tab-idle"}">${lbl}</button>`)
              .join("")}
          </div>
          <select id="kh-fd-history-place" class="h-9 rounded-xl px-3 text-xs font-semibold">
            <option value="all" ${placeFilter === "all" ? "selected" : ""}>All Places (Complete Portfolio)</option>
            ${placeOptions.map((po) => `<option value="${esc(po)}" ${placeFilter === po ? "selected" : ""}>${esc(po)}</option>`).join("")}
          </select>
        </div>
        ${
          filteredHistory.length
            ? `<div class="space-y-2.5">
                ${filteredHistory
                  .map((e) => {
                    const isFd = isSavingFdCategory(e.utilizationCategory);
                    const mat = Number(e.projectedMaturity) > 0 ? Number(e.projectedMaturity) : Number(e.initialAmount) || 0;
                    const gain = Math.max(0, roundMoney2(mat - (Number(e.initialAmount) || 0)));
                    return `
                      <div class="kh-lfd-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" data-testid="fd-history-row-${esc(e.id)}">
                        <div class="space-y-1 min-w-0">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="text-sm font-extrabold text-slate-900">${esc(e.purpose || "Portfolio Entry")}</span>
                            <span class="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${isFd ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}">${esc(e.utilizationCategory)}</span>
                            <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">${esc(e.sourcePlace || "General")}</span>
                          </div>
                          <div class="text-xs text-slate-600 font-mono">
                            Start: ${esc(formatDisplayDateDDMMYYYY(e.startDate) || "-")} ${isFd ? `· Rate: ${Number(e.interestRate) || 0}% p.a. · Tenure: ${Number(e.tenureYears) || 0} yrs` : ""}
                          </div>
                          ${e.notes ? `<div class="text-[11px] text-slate-500">${esc(e.notes)}</div>` : ""}
                        </div>
                        <div class="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <div class="text-right font-mono">
                            <div class="text-sm font-extrabold text-slate-900">₹${formatINR(e.initialAmount)}</div>
                            ${isFd ? `<div class="text-[11px] font-bold text-emerald-700">Maturity: ₹${formatINR(mat)} (+₹${formatINR(gain)})</div>` : `<div class="text-[11px] text-slate-500">Utilized</div>`}
                          </div>
                          <div class="flex items-center gap-1.5">
                            <button type="button" data-fd-edit-entry="${esc(e.id)}" class="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Edit</button>
                            <button type="button" data-fd-delete-entry="${esc(e.id)}" class="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer">${iconHtml("trash-2", "h-3.5 w-3.5")}</button>
                          </div>
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="kh-lfd-card rounded-2xl p-8 text-center text-xs text-slate-500">No FD or portfolio records found in Google Sheets for this filter.</div>`
        }
      </div>`;
  } else {
    const proj = computeFiveYearFdCashflowAndTds(
      fdEntries,
      Number(lfd.tdsRatePercent) || 10,
      Number(lfd.tdsThreshold) || 40000,
      getISTDateParts().year
    );
    subContent = `
      <div class="space-y-4" data-testid="fd-view-projection">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div class="kh-lfd-card rounded-2xl p-4"><div class="text-[11px] font-extrabold uppercase text-slate-500">ACTIVE FD PRINCIPAL</div><div class="text-2xl font-extrabold font-mono text-slate-900 mt-1">₹${formatINR(proj.totalPrincipal)}</div><div class="text-xs text-slate-500 mt-1">${proj.activeFdCount} active FD saving entr${proj.activeFdCount === 1 ? "y" : "ies"}</div></div>
          <div class="kh-lfd-card rounded-2xl p-4"><div class="text-[11px] font-extrabold uppercase text-emerald-700">5-YR GROSS INTEREST</div><div class="text-2xl font-extrabold font-mono text-emerald-700 mt-1">₹${formatINR(proj.cumulativeGrossInterest)}</div><div class="text-xs text-slate-500 mt-1">Quarterly compounding estimate</div></div>
          <div class="kh-lfd-card rounded-2xl p-4"><div class="text-[11px] font-extrabold uppercase text-rose-700">ESTIMATED 5-YR TDS</div><div class="text-2xl font-extrabold font-mono text-rose-700 mt-1">₹${formatINR(proj.cumulativeTds)}</div><div class="text-xs text-slate-500 mt-1">${Number(lfd.tdsRatePercent)}% TDS if annual interest &gt; ₹${formatINR(lfd.tdsThreshold)}</div></div>
          <div class="kh-lfd-card rounded-2xl p-4"><div class="text-[11px] font-extrabold uppercase text-blue-700">NET 5-YR CORPUS</div><div class="text-2xl font-extrabold font-mono text-blue-700 mt-1">₹${formatINR(proj.finalNetCorpus)}</div><div class="text-xs font-mono text-slate-600 mt-1">Net Interest: ₹${formatINR(proj.cumulativeNetInterest)}</div></div>
        </div>
        <div class="kh-lfd-card rounded-2xl overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">5-Year Cashflow &amp; TDS Projection Schedule</h4>
              <p class="text-[11px] text-slate-500">Based on all active Saving / Fixed Deposit (FD) entries in Google Sheets</p>
            </div>
            <div class="flex items-center gap-2 text-xs">
              <label for="kh-fd-tds-threshold" class="font-bold text-slate-600">TDS Threshold:</label>
              <select id="kh-fd-tds-threshold" class="h-8 rounded-lg px-2.5 text-xs font-mono font-bold">
                <option value="40000" ${Number(lfd.tdsThreshold) === 40000 ? "selected" : ""}>₹40,000 (Standard)</option>
                <option value="50000" ${Number(lfd.tdsThreshold) === 50000 ? "selected" : ""}>₹50,000 (Senior Citizen)</option>
              </select>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                <tr>
                  <th class="px-4 py-3">Year</th>
                  <th class="px-4 py-3 text-right">Opening Corpus (₹)</th>
                  <th class="px-4 py-3 text-right">Gross Interest (₹)</th>
                  <th class="px-4 py-3 text-right">TDS Deduction (₹)</th>
                  <th class="px-4 py-3 text-right">Net Interest (₹)</th>
                  <th class="px-4 py-3 text-right">Closing Corpus (₹)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 font-mono">
                ${
                  proj.activeFdCount
                    ? proj.yearlyRows
                        .map(
                          (r) => `
                          <tr class="hover:bg-slate-50">
                            <td class="px-4 py-3 font-sans font-extrabold text-slate-900">Year ${r.yearIndex} <span class="text-slate-500 font-mono font-normal">(${r.calendarYear})</span></td>
                            <td class="px-4 py-3 text-right text-slate-800">₹${formatINR(r.openingCorpus)}</td>
                            <td class="px-4 py-3 text-right font-bold text-emerald-700">+₹${formatINR(r.grossInterest)}</td>
                            <td class="px-4 py-3 text-right font-bold ${r.tdsDeducted > 0 ? "text-rose-700" : "text-slate-400"}">${r.tdsDeducted > 0 ? `-₹${formatINR(r.tdsDeducted)}` : "₹0"}</td>
                            <td class="px-4 py-3 text-right font-bold text-blue-700">+₹${formatINR(r.netInterest)}</td>
                            <td class="px-4 py-3 text-right font-extrabold text-slate-900">₹${formatINR(r.closingCorpus)}</td>
                          </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="6" class="px-4 py-8 text-center font-sans text-slate-500">Add at least one "Saving / Fixed Deposit (FD)" entry to view your 5-Year Cashflow &amp; TDS Projection.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="space-y-5" data-testid="lfd-panel-fd">
      <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Fixed deposit views">
        ${[
          ["calculator", "1. Calculate & Add FD / Portfolio"],
          ["history", `2. FD & Portfolio History (${fdEntries.length})`],
          ["projection", "3. 5-Year Cashflow & TDS Projection"],
        ]
          .map(([id, label]) => {
            const isSel = sub === id;
            return `<button type="button" role="tab" aria-selected="${isSel}" data-fd-subtab="${id}" data-testid="fd-subtab-${id}" class="h-10 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${isSel ? "kh-lfd-tab-active" : "kh-lfd-tab-idle"}">${label}</button>`;
          })
          .join("")}
      </div>
      ${subContent}
    </div>`;
}

function renderLandAndFdModal(properties, bills) {
  const lfd = state.landFd;
  const activeTab = lfd.activeTab === "fd" ? "fd" : "land";
  return `
    <div role="region" aria-label="Land Records and Fixed Deposit (FD)" data-testid="land-fd-modal" class="kh-inline-panel-section w-full">
      <div class="kh-land-fd-panel kh-inline-panel-card w-full overflow-hidden flex flex-col">
        <div class="px-3.5 sm:px-6 py-2.5 sm:py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Land Records and Fixed Deposit sections">
            <button type="button" role="tab" aria-selected="${activeTab === "land"}" data-lfd-tab="land" data-testid="lfd-tab-land" class="h-9 sm:h-10 px-3.5 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition cursor-pointer ${activeTab === "land" ? "kh-lfd-tab-active" : "kh-lfd-tab-idle"}">
              ${iconHtml("map", "h-4 w-4")}
              <span>Land Records (Khyat)</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === "fd"}" data-lfd-tab="fd" data-testid="lfd-tab-fd" class="h-9 sm:h-10 px-3.5 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition cursor-pointer ${activeTab === "fd" ? "kh-lfd-tab-active" : "kh-lfd-tab-idle"}">
              ${iconHtml("landmark", "h-4 w-4")}
              <span>Fixed Deposit (FD)</span>
            </button>
          </div>
          ${lfd.error ? `<div class="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">${esc(lfd.error)}</div>` : ""}
        </div>
        <div class="kh-inline-panel-body p-3.5 sm:p-6 pb-28 sm:pb-8">
          ${activeTab === "land" ? renderLandRecordsTabHtml() : renderFixedDepositTabHtml(properties, bills)}
        </div>
      </div>
    </div>`;
}

window.renderPageMainContent = function renderLandPageContent() {
  const sortedProps = sortPropertiesByName(state.workspace.properties);
  const firstPropName = sortedProps[0]?.name || "General / Combined Pool";
  if (state.landFd?.fdDraft && !state.landFd.fdDraft.sourcePlace) {
    state.landFd.fdDraft.sourcePlace = firstPropName;
  }
  return renderLandAndFdModal(sortedProps, state.workspace.bills || []);
};

window.onPageBootReady = function onLandPageBootReady() {
  loadLandAndFdData(state.landFd.loadedOnce).catch(() => {});
};