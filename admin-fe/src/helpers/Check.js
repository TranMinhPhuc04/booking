import { isNil, isEmpty, every } from 'lodash';

const isTrulyEmpty = (value) => isNil(value) || isEmpty(value);

const isEmptyTenant = (tenant) => every(tenant, isTrulyEmpty);

export { isEmptyTenant }