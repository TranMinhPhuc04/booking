interface ILogin {
  account: string
  password: string
}

interface IRegister {
  username: string
  email: string
  password: string
  terms?: boolean
}

export type { ILogin, IRegister }
