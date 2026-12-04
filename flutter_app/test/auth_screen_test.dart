import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noesis/screens/auth_screen.dart';

void main() {
  testWidgets('sign-in screen opens the forgot-password form', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: AuthScreen()),
    );
    await tester.pump();

    await tester.tap(find.text('Forgot password?'));
    await tester.pump();

    expect(find.text('Reset your password'), findsOneWidget);
    expect(find.text('Send reset code'), findsOneWidget);
    expect(find.text('Back to sign in'), findsOneWidget);
  });
}
