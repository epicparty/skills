import { ScrollView, Text } from 'react-native';
import { formatMoney } from '../../../packages/money/format.mjs';

export function ProductScreen({ product }) {
  return (
    <ScrollView>
      <Text accessibilityRole="header">{product.name}</Text>
      <Text>{product.about}</Text>
      <Text>{formatMoney(product.cents)}</Text>
    </ScrollView>
  );
}
