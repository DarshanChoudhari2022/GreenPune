export const mobileLabel = "+91 86055 89062";
export const mobileHref = "tel:+918605589062";

export function whatsappHref(message?: string) {
  const url = "https://wa.me/918605589062";
  return message ? url + "?text=" + encodeURIComponent(message) : url;
}
