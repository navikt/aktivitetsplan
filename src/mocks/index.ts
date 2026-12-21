import { setupWorker } from 'msw/browser';

import { handlers } from './handlers';
import { injectDecoratorClientSide } from '@navikt/nav-dekoratoren-moduler';

const worker = setupWorker(...handlers);

export default () =>
    worker.start({
        serviceWorker: {
            url: `${import.meta.env.BASE_URL}mockServiceWorker.js`,
        },
        onUnhandledFrame: ({ frame, defaults }) => {
            const hostBlacklist = ['nav.psplugin.com', 'dekoratoren.ekstern.dev.nav.no'];
            const ignoredFileExtensions = ['.ts', '.js', '.tsx', '.jsx', 'css', 'svg', 'png', '.less'];

            const data = frame.data;
            if (
                frame.protocol === 'http' &&
                typeof data === 'object' &&
                data !== null &&
                'request' in data &&
                data.request instanceof Request
            ) {
                const url = new URL(data.request.url);

                const ignore =
                    hostBlacklist.some((route) => url.host.includes(route)) ||
                    ignoredFileExtensions.some((fileExtension) => url.pathname.endsWith(fileExtension));
                if (ignore) {
                    return;
                }
            }

            defaults.warn();
        },
    });

injectDecoratorClientSide({
    env: 'dev',
    params: {
        simple: false,
        chatbot: true,
    },
});
