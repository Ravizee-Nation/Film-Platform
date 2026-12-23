import { useLocalSearchParams } from 'expo-router';
import { InvestorProjectScreen } from '../../src/screens/InvestorProjectScreen';

export default function InvestorProjectRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <InvestorProjectScreen id={id} />;
}
