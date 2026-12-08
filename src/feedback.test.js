import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FEEDBACK_FORM_URL, getFeedbackLinkProps } from "./feedback.js";

describe("UX-06: In-App Feedback & Bug Reporting", () => {
  it("exposes a valid HTTPS feedback form URL", () => {
    // Setup
    const url = FEEDBACK_FORM_URL;

    // Execute
    const parsed = new URL(url);

    // Assert
    assert.equal(parsed.protocol, "https:");

    // Teardown
    // Pure constant validation; no external state to clean up
  });

  it("returns safe new-tab anchor attributes for external form navigation", () => {
    // Setup
    const customUrl = "https://docs.google.com/forms/d/e/1FAIpQLScJfFEd7wUYYt3rLPrP0hNsfANkWrWu-rFkbtWvliyA_hBnNA/viewform?usp=publish-editor";

    // Execute
    const props = getFeedbackLinkProps(customUrl);

    // Assert
    assert.equal(
      props.href,
      "https://docs.google.com/forms/d/e/1FAIpQLScJfFEd7wUYYt3rLPrP0hNsfANkWrWu-rFkbtWvliyA_hBnNA/viewform?usp=publish-editor",
    );
    assert.equal(props.target, "_blank");
    assert.equal(props.rel, "noopener noreferrer");

    // Teardown
    // Pure function; no external state to clean up
  });

  it("falls back to the default FEEDBACK_FORM_URL when no override is passed", () => {
    // Setup
    const defaultUrl = FEEDBACK_FORM_URL;

    // Execute
    const props = getFeedbackLinkProps();

    // Assert
    assert.equal(props.href, defaultUrl);

    // Teardown
    // Pure function; no external state to clean up
  });
});
