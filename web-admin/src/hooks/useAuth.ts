import { useAppSelector } from '@/store/hooks'
import { selectAuthToken, selectAuthUser, selectIsAuthenticated } from '@/store/authSlice'

export const useAuth = () => {
  const token = useAppSelector(selectAuthToken)
  const user = useAppSelector(selectAuthUser)
  const isAuthenticated = useAppSelector(selectIsAuthenticated)

  return {
    token,
    user,
    isAuthenticated,
  }
}
