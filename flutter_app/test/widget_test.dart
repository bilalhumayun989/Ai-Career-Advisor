import 'package:flutter_test/flutter_test.dart';

import 'package:noesis/app.dart';

void main() {
  testWidgets('Noesis home screen renders', (WidgetTester tester) async {
    await tester.pumpWidget(const CareerAiApp());
    await tester.pumpAndSettle();

    expect(find.text('Noesis'), findsOneWidget);
    expect(find.text('Your career,'), findsOneWidget);
    expect(find.text('reimagined.'), findsOneWidget);
  });
}
