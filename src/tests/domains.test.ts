
import { test } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert";

import {
    normalizeDomain,
    getDomainFromUrl,
    domainsMatch,
    extractObjectiveDomains,
    isDomainComplete,
} from "../domains.js";

test("normalizeDomain removes www and converts to lowercase", () => {
    strictEqual(normalizeDomain("WWW.Example.COM"), "example.com");
});

test("getDomainFromUrl extracts the hostname", () => {
    strictEqual(
        getDomainFromUrl("https://www.example.com/page"),
        "example.com"
    );
});

test("domainsMatch recognizes subdomains", () => {
    strictEqual(domainsMatch("shop.example.com", "example.com"), true);
});

test("domainsMatch rejects unrelated domains", () => {
    strictEqual(domainsMatch("example.com", "google.com"), false);
});

test("extractObjectiveDomains removes trailing punctuation", () => {
    deepStrictEqual(
        extractObjectiveDomains("Open https://example.com, then inspect it."),
        ["example.com"]
    );
});

test("extractObjectiveDomains preserves domain order without duplicates", () => {
    deepStrictEqual(
        extractObjectiveDomains(
            "Visit https://example.com, then https://google.com, then example.com"
        ),
        ["example.com", "google.com"]
    );
});

test("a random click does not complete an inspection objective", () => {
    const status = {
        filled: false,
        submitted: false,
        clicked: true,
        clickedResult: false,
        cookieHandled: false,
    };

    strictEqual(
        isDomainComplete(
            "example.com",
            status,
            "Open https://example.com and inspect the page title and visible content."
        ),
        false
    );
});

test("a submission alone does not complete an inspection objective", () => {
    const status = {
        filled: false,
        submitted: true,
        clicked: false,
        clickedResult: false,
        cookieHandled: false,
    };

    strictEqual(
        isDomainComplete(
            "example.com",
            status,
            "Open https://example.com and inspect the page title and visible content."
        ),
        false
    );
});