import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function fakeApiDelayPlugin(): Plugin {
  const json = (res: any, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

  const routes: Record<string, unknown> = {
    "/api/countries": [
      { value: "us", label: "United States" },
      { value: "gb", label: "United Kingdom" },
      { value: "ca", label: "Canada" },
      { value: "de", label: "Germany" },
      { value: "fr", label: "France" },
      { value: "jp", label: "Japan" },
      { value: "ae", label: "United Arab Emirates" },
      { value: "sa", label: "Saudi Arabia" },
      { value: "eg", label: "Egypt" },
    ],
    "/api/genders": [
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
    ],
    "/api/mobile-country-codes": [
      { value: "+1", label: "+1 (US/CA)" },
      { value: "+44", label: "+44 (UK)" },
      { value: "+49", label: "+49 (DE)" },
      { value: "+33", label: "+33 (FR)" },
      { value: "+81", label: "+81 (JP)" },
      { value: "+971", label: "+971 (UAE)" },
      { value: "+966", label: "+966 (KSA)" },
      { value: "+20", label: "+20 (EG)" },
    ],
  };

  return {
    name: "fake-api-delay",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || req.method !== "GET") return next();

        const url = req.url.split("?")[0];
        const payload = routes[url];
        if (!payload) return next();

        await sleep(4000);
        json(res, 200, payload);
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), fakeApiDelayPlugin()],
});
