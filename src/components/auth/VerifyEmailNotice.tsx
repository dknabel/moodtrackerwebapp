interface Props {
  email: string
}

export function VerifyEmailNotice({ email }: Props) {
  return (
    <p className="break-words">
      We sent a verification link to <strong>{email}</strong>. Click it to finish signing up.
    </p>
  )
}
