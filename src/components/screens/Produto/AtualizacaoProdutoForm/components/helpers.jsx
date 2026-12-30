export const httpTohttps = (url) => {
  if (url.startsWith("http://")) {
    return url.replace(/^http:\/\//, "https://");
  }
  return url;
};
