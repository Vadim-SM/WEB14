import { requireElement } from './dom.js';
import { renderLookup, renderRelated, renderReviews } from './details.js';
import { loadDetails } from './details-loader.js';
import { isAbortError, NotFoundError } from './errors.js';
import { withTimeout } from './latest-request.js';
import { createMockService, readMockOptions } from './mock-service.js';
const service = createMockService(readMockOptions(window.location.search));
const status = requireElement('#details-status', HTMLElement);
const page = {
    refs: {
        title: requireElement('#item-title', HTMLHeadingElement),
        crumb: requireElement('#crumb-current', HTMLLIElement),
        image: requireElement('#item-image', HTMLImageElement),
        caption: requireElement('#item-caption', HTMLElement),
        definitions: requireElement('#item-definitions', HTMLElement),
        description: requireElement('#item-description', HTMLParagraphElement),
        program: requireElement('#item-program', HTMLTableSectionElement),
    },
    content: requireElement('#item-content', HTMLElement),
    notFound: requireElement('#not-found', HTMLElement),
};
const reviewsRefs = {
    section: requireElement('#reviews', HTMLElement),
    status: requireElement('#reviews-status', HTMLElement),
    list: requireElement('#reviews-list', HTMLElement),
};
const relatedRefs = {
    section: requireElement('#related', HTMLElement),
    list: requireElement('#related-list', HTMLElement),
    template: requireElement('#card-template', HTMLTemplateElement),
};
async function main() {
    const started = performance.now();
    const id = new URLSearchParams(window.location.search).get('id');
    status.textContent = 'Завантаження…';
    if (id === null) {
        renderLookup({ status: 'not-found', id }, page);
        status.textContent = '';
        return;
    }
    try {
        const data = await loadDetails(service, id, withTimeout(new AbortController().signal, 5000));
        renderLookup({ status: 'found', item: data.item }, page);
        renderReviews(data.reviews, reviewsRefs);
        renderRelated(data.related, relatedRefs);
        status.textContent = '';
        console.log(`Сторінку завантажено за ${Math.round(performance.now() - started)} мс`);
    }
    catch (error) {
        if (error instanceof NotFoundError) {
            renderLookup({ status: 'not-found', id: error.id }, page);
            status.textContent = '';
        }
        else if (isAbortError(error)) {
            status.textContent = 'Сервер не відповів вчасно. Спробуйте оновити сторінку.';
        }
        else {
            status.textContent = 'Не вдалося завантажити вправу. Спробуйте пізніше.';
        }
        if (!(error instanceof NotFoundError)) {
            console.error(error);
        }
    }
}
void main();
//# sourceMappingURL=details-page.js.map