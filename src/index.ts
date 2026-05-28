import { Hono } from "hono";

type Bindings = {
	ALLOWED_ORIGINS?: string;
};

const defaultAllowedOrigins = ["http://localhost:3000"];
const messageType = "iframe-sandbox:render";

const app = new Hono<{ Bindings: Bindings }>();

app.get("/", (c) => {
	return c.text("iframe sandbox is running");
});

app.get("/embed", (c) => {
	const allowedOrigins = splitEnvList(
		c.env.ALLOWED_ORIGINS,
		defaultAllowedOrigins,
	);
	const frameAncestors = ["'self'", ...allowedOrigins].join(" ");

	return c.html(createEmbedDocument(allowedOrigins), 200, {
		"Cache-Control": "no-store",
		"Content-Security-Policy": createContentSecurityPolicy(frameAncestors),
		"Permissions-Policy":
			"accelerometer=(), ambient-light-sensor=(), autoplay=*, bluetooth=(), browsing-topics=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=*, fullscreen=*, gamepad=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), local-fonts=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=*, publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()",
		"Referrer-Policy": "no-referrer",
		"X-Content-Type-Options": "nosniff",
	});
});

function splitEnvList(value: string | undefined, fallback: string[]) {
	const items = value
		?.split(/[\s,]+/)
		.map((item) => item.trim())
		.filter(Boolean);

	return items?.length ? items : fallback;
}

function createContentSecurityPolicy(frameAncestors: string) {
	return [
		"default-src 'none'",
		"base-uri 'none'",
		"form-action 'none'",
		"img-src https: http: data: blob:",
		"media-src https: http: data: blob:",
		"font-src https: http: data:",
		"style-src 'unsafe-inline' https: http:",
		"script-src 'unsafe-inline' https: http:",
		"connect-src https: http:",
		"frame-src https: http:",
		"child-src https: http:",
		`frame-ancestors ${frameAncestors}`,
	].join("; ");
}

function createEmbedDocument(allowedParentOrigins: string[]) {
	const allowedParentOriginsJson = JSON.stringify(allowedParentOrigins).replaceAll(
		"<",
		"\\u003c",
	);

	return `<!doctype html>
<html>
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<style>
			html, body { margin: 0; width: 100%; height: 100%; background: transparent; }
			body { display: grid; place-items: center; overflow: hidden; }
			#root { width: 100%; height: 100%; display: grid; place-items: center; }
			iframe, embed, object, video { width: 100% !important; height: 100% !important; border: 0; }
			blockquote { max-width: 100% !important; margin: 0 !important; }
		</style>
	</head>
	<body>
		<div id="root"></div>
		<script>
			const messageType = ${JSON.stringify(messageType)};
			const allowedParentOrigins = new Set(${allowedParentOriginsJson});
			const root = document.getElementById("root");

			function isAllowedOrigin(origin) {
				return allowedParentOrigins.has("*") || allowedParentOrigins.has(origin);
			}

			function renderHtml(html) {
				root.innerHTML = html;

				for (const script of Array.from(root.querySelectorAll("script"))) {
					const replacement = document.createElement("script");
					for (const attribute of Array.from(script.attributes)) {
						replacement.setAttribute(attribute.name, attribute.value);
					}
					replacement.textContent = script.textContent;
					script.replaceWith(replacement);
				}
			}

			window.addEventListener("message", (event) => {
				if (!isAllowedOrigin(event.origin)) return;
				if (!event.data || event.data.type !== messageType) return;
				if (typeof event.data.html !== "string") return;

				renderHtml(event.data.html);
				event.source?.postMessage({ type: "iframe-sandbox:rendered" }, event.origin);
			});
		</script>
	</body>
</html>`;
}

export default app;
