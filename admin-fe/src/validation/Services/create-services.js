import * as Yup from 'yup';

const buildValidationSchema = (t) =>
  Yup.object().shape({
    name: Yup.string()
      .required(t('service.validation.name.required'))
      .min(3, t('service.validation.name.minLength')),
    service_group_id: Yup.string().required(t('service.validation.group.required')),
    service_type: Yup.string()
      .required(t('service.validation.type.required'))
      .oneOf(['treatment', 'touch-up'], t('service.validation.type.invalid')),
    beforeTouchUpDate: Yup.number().when('activeTouchUp', (activeTouchUp, schema) => {
      if (activeTouchUp) {
        return schema
          .typeError(t('service.validation.touchUpDate.typeError'))
          .min(0, t('service.validation.touchUpDate.min'))
          .max(99, t('service.validation.touchUpDate.max'));
      }
      return schema.notRequired();
    }),
    duration: Yup.number(t('service.validation.duration.typeError'))
      .transform((value, originalValue) => {
        // Transform empty string to undefined
        if (originalValue === '' || originalValue === null || originalValue === undefined) {
          return undefined;
        }
        return value;
      })
      .required(t('service.validation.duration.required'))
      .min(1, t('service.validation.duration.min')),
    deposit: Yup.number(t('service.validation.deposit.typeError'))
      .required(t('service.validation.deposit.required'))
      .min(0, t('service.validation.deposit.min'))
      .default(0),
    price: Yup.number(t('service.validation.price.typeError'))
      .required(t('service.validation.price.required'))
      .min(0, t('service.validation.price.min'))
      .default(0),
    visibility: Yup.string().required(t('service.validation.visibility.required')),
    tag: Yup.array()
      .of(Yup.string())
      .min(1, t('service.validation.tag.min'))
      .required(t('service.validation.tag.required')),
  });

export default buildValidationSchema;
