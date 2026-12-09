import * as Yup from 'yup';

const validationSchema = Yup.object().shape({
  name: Yup.string().required('Service name is required'),
  description: Yup.string().required('Description is required'),
  category: Yup.string().required('Category is required'),
  duration: Yup.string().required('Duration is required'),
  max_price: Yup.string().required('Max price is required'),
  min_price: Yup.string().required('Min price is required'),
  status: Yup.string().oneOf(['ACTIVE', 'INACTIVE'], 'Invalid status'),
  image_of_service: Yup.mixed()
    .nullable()
    .required('Image is required')
    .test(
      'fileType',
      'Unsupported File Format',
      (value) => !value || (value && ['image/jpeg', 'image/png', 'image/jpg'].includes(value.type))
    ),
});

export default validationSchema;
