import * as Yup from 'yup';

const validationSchema = Yup.object().shape({
  identity: Yup.string().required('Please enter your email or username.'),
  // password: Yup.string()
  //   .required('Please enter your password.')
  //   .min(6, 'Password is too short - must be at least 6 chars.'),
});

export default validationSchema;
