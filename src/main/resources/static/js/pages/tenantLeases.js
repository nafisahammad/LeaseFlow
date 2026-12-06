/**
 * Tenant Leases Management Module
 */

import { api } from '../api.js';
import { renderTenantLayout, bindLayoutEvents } from '../layout.js';
import { renderSkeletonTable } from '../ui/skeleton.js';
import { renderEmptyState } from '../ui/empty.js';
import { renderLeaseBadge } from '../ui/badge.js';
import { escapeHtml, formatCurrency, formatDate } from '../ui/form.js';
import { toast } from '../ui/toast.js';

let currentFilterStatus = '';

export async function renderTenantLeases() {
    const appEl = document.getElementById('app');
    appEl.innerHTML = renderTenantLayout(`
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <div>
                <h4 class="fw-bold mb-1">My Lease Agreements</h4>
                <p class="text-muted mb-0 small">View and manage all rental units and lease agreements attached to your account</p>
            </div>
        </div>

        <!-- Filter Bar -->
        <div class="card p-2 mb-4">
            <div class="d-flex flex-wrap gap-2 align-items-center">
                <span class="small fw-semibold text-muted px-2">Filter Status:</span>
                <button class="btn btn-sm ${currentFilterStatus === '' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="">All</button>
                <button class="btn btn-sm ${currentFilterStatus === 'ACTIVE' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="ACTIVE">Active</button>
                <button class="btn btn-sm ${currentFilterStatus === 'NOTICE_SERVED' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="NOTICE_SERVED">Notice Served</button>
                <button class="btn btn-sm ${currentFilterStatus === 'DRAFT' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="DRAFT">Draft</button>
                <button class="btn btn-sm ${currentFilterStatus === 'TERMINATED' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="TERMINATED">Terminated</button>
                <button class="btn btn-sm ${currentFilterStatus === 'SETTLED' ? 'btn-primary' : 'btn-outline-secondary'} tenant-lease-filter-btn" data-status="SETTLED">Settled</button>
            </div>
        </div>

        <div id="tenantLeasesContainer">
            ${renderSkeletonTable(4, 6)}
        </div>
    `, 'leases');
    bindLayoutEvents();

    initFilterButtons();
    await loadTenantLeases();
}

function initFilterButtons() {
    document.querySelectorAll('.tenant-lease-filter-btn').forEach(btn => {
        btn.onclick = async () => {
            currentFilterStatus = btn.getAttribute('data-status');
            document.querySelectorAll('.tenant-lease-filter-btn').forEach(b => {
                b.className = 'btn btn-sm btn-outline-secondary tenant-lease-filter-btn';
            });
            btn.className = 'btn btn-sm btn-primary tenant-lease-filter-btn';
            await loadTenantLeases();
        };
    });
}

async function loadTenantLeases() {
    const container = document.getElementById('tenantLeasesContainer');
    if (!container) return;

    try {
        const res = await api.get('/api/v1/leases/my-leases', { size: 50 });
        const allLeases = res.content || [];
        const leases = currentFilterStatus
            ? allLeases.filter(l => l.status === currentFilterStatus)
            : allLeases;

        if (leases.length === 0) {
            container.innerHTML = renderEmptyState({
                title: 'No Leases Found',
                description: currentFilterStatus
                    ? `No lease agreements with status ${currentFilterStatus}.`
                    : 'You currently have no lease agreements attached to your account.'
            });
            return;
        }

        container.innerHTML = `
            <div class="card p-3">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Lease #</th>
                                <th>Property &amp; Unit</th>
                                <th>Period</th>
                                <th>Monthly Rent</th>
                                <th>Deposit</th>
                                <th>Status</th>
                                <th class="text-end">Manage</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${leases.map(l => `
                                <tr>
                                    <td class="fw-medium font-monospace">#LSE-${l.id}</td>
                                    <td>
                                        <div class="fw-semibold">${escapeHtml(l.propertyName)}</div>
                                        <small class="text-muted">Unit ${escapeHtml(l.unitNumber)}</small>
                                    </td>
                                    <td class="small">
                                        ${formatDate(l.startDate)} <i class="bi bi-arrow-right mx-1 text-muted"></i> ${formatDate(l.endDate)}
                                    </td>
                                    <td class="fw-semibold tabular-nums">${formatCurrency(l.baseRent)}</td>
                                    <td class="tabular-nums text-muted">${formatCurrency(l.securityDeposit)}</td>
                                    <td>${renderLeaseBadge(l.status)}</td>
                                    <td class="text-end">
                                        <a href="#/leases/${l.id}" class="btn btn-sm btn-outline-primary">
                                            <i class="bi bi-box-arrow-up-right me-1"></i>Manage
                                        </a>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    } catch (err) {
        toast.error('Failed to load your leases: ' + err.message);
    }
}
