export const FEEDBACK_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLScJfFEd7wUYYt3rLPrP0hNsfANkWrWu-rFkbtWvliyA_hBnNA/viewform?usp=publish-editor";

export function getFeedbackLinkProps(url = FEEDBACK_FORM_URL) {
  return {
    href: url,
    target: "_blank",
    rel: "noopener noreferrer",
  };
}
