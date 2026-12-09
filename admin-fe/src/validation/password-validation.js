const isNumber = (value) => /^(?=.*[0-9]).+$/.test(value);

const isLowercaseChar = (value) => /^(?=.*[a-z]).+$/.test(value);

const isUppercaseChar = (value) => /^(?=.*[A-Z]).+$/.test(value);

const isSpecialChar = (value) => /^(?=.*[-+_!@#$%^&*.,?]).+$/.test(value);

const minLength = (value) => value.length > 7;

export { isNumber, isLowercaseChar, isUppercaseChar, isSpecialChar, minLength };
