import { UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from './auth/useAuth'

interface CustomerAccountLinkProps {
  className: string
}

function CustomerAccountLink({ className }: CustomerAccountLinkProps) {
  const { session } = useAuth()
  return (
    <Link className={`customer-account-button ${className}`} to={session ? '/profile' : '/sign-in'}>
      <UserRound size={16} aria-hidden="true" />
      {session ? 'Account' : 'Sign In'}
    </Link>
  )
}

export default CustomerAccountLink
