import { updateFavoritesCount } from './actions.js';
import { renderCatalog } from './catalog.js';
import { applyFilters, calculateStats, countByCategory, countByLevel } from './collection.js';
import { isAbortError, isTimeoutError } from './errors.js';
import { categoryLabel, pluralize } from './format.js';
import { withTimeout } from './latest-request.js';
import { renderStats } from './stats.js';
const FORMS = { one: 'вправу', few: 'вправи', many: 'вправ', other: 'вправи' };
const TIMEOUT_MS = 5000;
function showLoading(view) {
    view.status.textContent = 'Завантаження…';
    view.list.setAttribute('aria-busy', 'true');
}
function showError(view, error) {
    const text = isTimeoutError(error)
        ? 'Сервер не відповів вчасно. Спробуйте ще раз.'
        : 'Не вдалося завантажити каталог. Спробуйте пізніше.';
    const item = view.list.ownerDocument.createElement('li');
    item.className = 'catalog__empty';
    item.textContent = text;
    view.list.replaceChildren(item);
    view.status.textContent = 'Помилка завантаження';
}
export async function loadCatalog(service, view, state, signal) {
    showLoading(view);
    try {
        const found = await service.searchItems(state.query, withTimeout(signal, TIMEOUT_MS));
        const result = applyFilters(found, { ...state, query: '' });
        const hasFilters = state.query.trim() !== '' || state.category !== 'all';
        const label = state.category === 'all' ? 'Усі' : categoryLabel(state.category);
        renderCatalog(result, view.list, view.template, {
            query: state.query,
            categoryLabel: label,
            total: hasFilters ? 1 : result.length,
        });
        renderStats(calculateStats(result), countByCategory(result), countByLevel(result), view.stats);
        view.status.textContent = `Знайдено ${result.length} ${pluralize(result.length, FORMS)}`;
        updateFavoritesCount(view.list, view.counter);
    }
    catch (error) {
        if (isAbortError(error) && signal.aborted) {
            return;
        }
        showError(view, error);
        console.error(error);
    }
    finally {
        if (!signal.aborted) {
            view.list.removeAttribute('aria-busy');
        }
    }
}
//# sourceMappingURL=catalog-loader.js.map