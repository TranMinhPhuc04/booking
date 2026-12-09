import slugify from 'slugify';

export const createSlug = (text, options = {}) => {
  if (!text) return '';

  const defaultOptions = {
    lower: true,
    strict: true,
    locale: 'vi',
    remove: /[*+~.()'"!:@]/g,
    ...options,
  };

  return slugify(text, defaultOptions);
};

export const isValidSlug = slug => {
  if (!slug) return false;
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  return slugRegex.test(slug);
};
