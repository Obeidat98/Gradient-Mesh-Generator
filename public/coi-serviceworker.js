/*! coi-serviceworker v0.1.7 | MIT License | https://github.com/gzuidhof/coi-serviceworker */
if (typeof window === 'undefined') {
    self.addEventListener("install", () => self.skipWaiting());
    self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

    self.addEventListener("fetch", (event) => {
        const request = event.request;
        if (request.cache === "only-if-cached" && request.mode !== "same-origin") {
            return;
        }

        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.status === 0) {
                        return response;
                    }

                    const newHeaders = new Headers(response.headers);
                    newHeaders.set("Cross-Origin-Embedder-Policy", "require-corp");
                    newHeaders.set("Cross-Origin-Opener-Policy", "same-origin");

                    return new Response(response.body, {
                        status: response.status,
                        statusText: response.statusText,
                        headers: newHeaders,
                    });
                })
                .catch((e) => {
                    console.error(e);
                    // Fallback to fetch without altering headers on error
                    return fetch(request);
                })
        );
    });
} else {
    (() => {
        const coi = {
            shouldRegister: () => true,
            shouldDeregister: () => false,
            doNotRegister: false,
            doNotDeregister: false,
            ...window.coi
        };

        if (coi.shouldDeregister() && coi.doNotDeregister !== true) {
            navigator.serviceWorker.getRegistrations().then(registrations => {
                for (let registration of registrations) {
                    registration.unregister();
                }
            });
        }

        if (coi.shouldRegister() && coi.doNotRegister !== true && "serviceWorker" in navigator) {
            const scriptPath = window.coi?.scriptName || "/coi-serviceworker.js";
            navigator.serviceWorker.register(scriptPath)
                .then((registration) => {
                    console.log("COI Service Worker registered with scope: ", registration.scope);
                    registration.addEventListener("updatefound", () => {
                        console.log("COI Service Worker update found, reloading...");
                        window.location.reload();
                    });
                    if (registration.active && !navigator.serviceWorker.controller) {
                        console.log("COI Service Worker active, reloading page to apply security context...");
                        window.location.reload();
                    }
                })
                .catch((err) => {
                    console.error("COI Service Worker registration failed: ", err);
                });
        }
    })();
}
