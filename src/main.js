import { initStorageIfEmpty, repairCategoriesIfNeeded } from './storage.js';
import {
  startRouter,
  getRoutePath,
  isKnownRoute,
  getRouteHtml,
} from './router.js';
import {
  subscribe,
  setCurrentPage,
  appendLog,
  getTools,
  getMaterials,
  getCategories,
  updateTool,
  updateMaterial,
  addToolRow,
  addMaterialRow,
  removeToolRow,
} from './state.js';
import { mountApp } from './ui/components.js';
import {
  openToolDetailModal,
  openStudentCheckoutModal,
  openItemReturnSubmissionModal,
  openRemoveToolConfirmModal,
  openAddToolModal,
} from './ui/tool-modals.js';
import { openAddDonationModal, openMaterialInfoModal } from './ui/donation-modals.js';
import { getOutQuantity } from './tool-inventory.js';
import { showToast } from './ui/toast.js';

function newToolId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tool-${crypto.randomUUID()}`;
  }
  return `tool-${Date.now()}`;
}

function newMaterialId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `mat-${crypto.randomUUID()}`;
  }
  return `mat-${Date.now()}`;
}

function normalizeDonationItemName(name) {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findMaterialDonationMatch(materials, itemName, category, condition) {
  const key = normalizeDonationItemName(itemName);
  return materials.find((m) => {
    return (
      normalizeDonationItemName(m.name ?? '') === key &&
      String(m.category ?? '') === String(category) &&
      String(m.condition ?? '') === String(condition)
    );
  });
}

function materialHasDisplayImage(m) {
  try {
    const raw = String(m?.image ?? '').trim();
    if (!raw) return false;
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Single delegated listener (paint swaps innerHTML; listener stays attached).
 * @param {HTMLElement} outlet
 */
function bindOutletInteractions(outlet) {
  outlet.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-action="add-tool"]');
    if (addBtn) {
      const toolCats = getCategories().filter((c) => (c.scope ?? 'tools') === 'tools');
      openAddToolModal(toolCats, (payload) => {
        const imageUrl = payload.image.trim();
        const stockRaw = Number(payload.stockQuantity);
        const stockQuantity = Number.isFinite(stockRaw)
          ? Math.min(9999, Math.max(1, Math.floor(stockRaw)))
          : 1;
        const row = {
          id: newToolId(),
          name: payload.name,
          category: payload.category,
          homeLocation: payload.homeLocation.trim(),
          status: 'available',
          stockQuantity,
        };
        try {
          const u = new URL(imageUrl);
          if ((u.protocol === 'http:' || u.protocol === 'https:') && imageUrl) {
            row.image = imageUrl;
          }
        } catch {
          /* no valid image */
        }
        addToolRow(row);
        appendLog({ type: 'add_tool', toolId: row.id });
        showToast('Tool added.', 'success');
      });
      return;
    }

    const donateBtn = e.target.closest('[data-action="add-donation"]');
    if (donateBtn) {
      const matCats = getCategories().filter((c) => (c.scope ?? 'tools') === 'materials');
      openAddDonationModal(matCats, (payload) => {
        const materials = getMaterials();
        const match = findMaterialDonationMatch(
          materials,
          payload.itemName,
          payload.category,
          payload.condition,
        );
        const qty = Math.min(
          99999,
          Math.max(1, Math.floor(Number(payload.quantity)) || 1),
        );

        let optionalImage = '';
        try {
          const imageUrl = payload.image.trim();
          const u = new URL(imageUrl);
          if ((u.protocol === 'http:' || u.protocol === 'https:') && imageUrl) {
            optionalImage = imageUrl;
          }
        } catch {
          /* no valid image */
        }

        const logBase = {
          type: 'material_donated',
          quantityAdded: qty,
          itemName: payload.itemName.trim(),
          category: payload.category,
          condition: payload.condition,
          studentId: payload.studentId.trim(),
          donorFirstName: payload.firstName.trim(),
          donorLastName: payload.lastName.trim(),
        };

        if (match) {
          const prev = Number(match.quantity);
          const base = Number.isFinite(prev) ? prev : 0;
          const patch = {
            id: match.id,
            quantity: base + qty,
          };
          if (optionalImage && !materialHasDisplayImage(match)) {
            patch.image = optionalImage;
          }
          updateMaterial(patch);
          appendLog({
            ...logBase,
            materialId: match.id,
            merged: true,
          });
          showToast('Donation merged into existing listing.', 'success');
        } else {
          const row = {
            id: newMaterialId(),
            name: payload.itemName.trim(),
            category: payload.category,
            condition: payload.condition,
            quantity: qty,
          };
          if (optionalImage) {
            row.image = optionalImage;
          }
          addMaterialRow(row);
          appendLog({
            ...logBase,
            materialId: row.id,
            merged: false,
          });
          showToast('Donation recorded.', 'success');
        }
      });
      return;
    }

    const materialBtn = e.target.closest('[data-material-id]');
    if (materialBtn instanceof HTMLElement && materialBtn.dataset.materialId) {
      const material = getMaterials().find((m) => m.id === materialBtn.dataset.materialId);
      if (!material) return;
      const cats = getCategories();
      openMaterialInfoModal(material, cats, (payload) => {
        const fresh = getMaterials().find((x) => x.id === material.id);
        const avail = Math.max(0, Math.floor(Number(fresh?.quantity ?? 0)));
        const take = Math.min(payload.quantity, avail);
        if (take < 1 || take > avail) {
          showToast('Not enough stock available.', 'error');
          return;
        }
        const next = avail - take;
        updateMaterial({ id: material.id, quantity: next });
        appendLog({
          type: 'material_taken',
          materialId: material.id,
          quantityTaken: take,
          remainingQuantity: next,
          studentId: payload.studentId,
          firstName: payload.firstName,
          lastName: payload.lastName,
        });
        showToast(`${take} unit(s) taken. ${next} remaining in inventory.`, 'success');
      });
      return;
    }

    const tile = e.target.closest('[data-tool-id]');
    if (tile instanceof HTMLElement && tile.dataset.toolId) {
      const tool = getTools().find((t) => t.id === tile.dataset.toolId);
      if (!tool) return;

      openToolDetailModal(tool, {
        onCheckout: (t) => {
          openStudentCheckoutModal(t, (payload) => {
            updateTool({
              id: t.id,
              status: 'checked_out',
              checkedOutMeta: {
                firstName: payload.firstName,
                lastName: payload.lastName,
                studentId: payload.studentId,
                date: payload.date,
                phone: payload.phone,
                quantity: payload.quantity,
              },
            });
            appendLog({
              type: 'tool_checked_out',
              toolId: t.id,
              studentId: payload.studentId,
              quantity: payload.quantity,
            });
            showToast('Checked out successfully', 'success');
          });
        },
        onReturn: (t) => {
          openItemReturnSubmissionModal(t, {
            onReturnProcessed: ({ quantityReturned, verifierType }) => {
              const out = getOutQuantity(t);
              const ret = Math.min(Math.max(1, quantityReturned), out);
              const newOut = out - ret;
              const meta =
                t.checkedOutMeta && typeof t.checkedOutMeta === 'object'
                  ? t.checkedOutMeta
                  : {};
              if (newOut <= 0) {
                updateTool({
                  id: t.id,
                  status: 'available',
                  checkedOutMeta: null,
                });
              } else {
                updateTool({
                  id: t.id,
                  status: 'checked_out',
                  checkedOutMeta: { ...meta, quantity: newOut },
                });
              }
              appendLog({
                type: 'tool_returned',
                toolId: t.id,
                quantityReturned: ret,
                remainingOut: Math.max(0, newOut),
                fullyReturned: newOut <= 0,
                verifierType,
              });
              showToast(
                newOut <= 0
                  ? 'Return completed.'
                  : `Returned ${ret}. ${newOut} still with borrower.`,
                'success',
              );
            },
            onEntrySubmitted: ({ quantityRecorded, verifierType, notes }) => {
              appendLog({
                type: 'tool_return_entry_submitted',
                toolId: t.id,
                quantityRecorded,
                verifierType,
                notes: notes || '',
              });
              showToast('Entry submitted (checkout unchanged).', 'success');
            },
          });
        },
        onRemove: (t) => {
          openRemoveToolConfirmModal(t, () => {
            removeToolRow(t.id);
            appendLog({
              type: 'remove_tool',
              toolId: t.id,
              name: t.name ?? '',
            });
            showToast('Tool removed.', 'success');
          });
        },
      });
    }
  });
}

/**
 * @param {ReturnType<typeof mountApp>} shell
 */
function paint(shell) {
  let path = getRoutePath();
  if (!isKnownRoute(path)) path = '/tools';

  setCurrentPage(path);

  try {
    shell.setRouteChrome(path);
    shell.outlet.innerHTML = getRouteHtml(path);
  } catch (err) {
    console.warn(err);
    shell.setRouteChrome('/tools');
    shell.outlet.innerHTML = getRouteHtml('/tools');
  }
}

async function boot() {
  try {
    await initStorageIfEmpty();
    await repairCategoriesIfNeeded();
  } catch (err) {
    console.warn(err);
  }

  const root = document.getElementById('app');
  if (!root) return;

  let shell;
  try {
    shell = mountApp(root);
  } catch (err) {
    console.error(err);
    root.innerHTML =
      '<div style="padding:24px;color:#fff;background:#000;font-family:&quot;Neue&quot;,&quot;Neue Display&quot;,&quot;Helvetica Neue&quot;,helvetica,sans-serif"><h1 style="margin-top:0;font-family:&quot;Neue Display&quot;,&quot;Neue&quot;,&quot;Helvetica Neue&quot;,sans-serif">Shell failed to mount</h1><p>Check the console. Fallback route: #/tools</p></div>';
    return;
  }

  bindOutletInteractions(shell.outlet);

  paint(shell);

  startRouter(() => paint(shell));
  subscribe(() => paint(shell));
}

boot();
