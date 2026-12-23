import { useRouter } from 'expo-router';
import { InvestorScreen } from '../../src/screens/InvestorScreen';

export default function InvestorRoute() {
  const router = useRouter();
  return (
    <InvestorScreen
      onOpenProject={(id) => router.push({ pathname: '/investor/[id]', params: { id } })}
    />
  );
}
