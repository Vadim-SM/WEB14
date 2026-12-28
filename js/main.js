import { requireElement } from './dom.js';
import { handleCatalogClick } from './actions.js';
import { loadCatalog } from './catalog-loader.js';
import { DEFAULT_STATE, readFilterState } from './filters.js';
import { isFormField } from './form-fields.js';
import { debounce } from './debounce.js';
import { createLatestRequest } from './latest-request.js';
import { createMockService, readMockOptions } from './mock-service.js';
const service = createMockService(readMockOptions(window.location.search));
const form = requireElement('#filters-form', HTMLFormElement);
const list = requireElement('#catalog-list', HTMLUListElement);
const counter = requireElement('#favorites-count', HTMLElement);
const queryInput = requireElement('#query', HTMLInputElement);
const view = {
    list,
    template: requireElement('#card-template', HTMLTemplateElement),
    status: requireElement('#results-message', HTMLElement),
    stats: requireElement('#stats-list', HTMLElement),
    counter,
};
const nextSignal = createLatestRequest();
const render = (state) => loadCatalog(service, view, state, nextSignal());
const renderFromForm = () => void render(readFilterState(new FormData(form)));
const renderDebounced = debounce(renderFromForm, 250);
form.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.name === 'query') {
        renderDebounced();
    }
});
form.addEventListener('change', (event) => {
    if (event.target instanceof Element && isFormField(event.target) && event.target.name !== 'query') {
        renderFromForm();
    }
});
form.addEventListener('submit', (event) => {
    event.preventDefault();
    renderFromForm();
});
form.addEventListener('reset', () => void render(DEFAULT_STATE));
list.addEventListener('click', (event) => handleCatalogClick(event, list, counter));
list.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-action="reset-filters"]') !== null) {
        form.reset();
        queryInput.focus();
    }
});
void render(DEFAULT_STATE);
//# sourceMappingURL=main.js.map