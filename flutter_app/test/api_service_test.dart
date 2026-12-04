import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:noesis/services/api_service.dart';

void main() {
  test('login rejects a successful response without a session token', () async {
    final api = ApiService(
      client: MockClient((_) async => http.Response('{}', 200)),
    );

    await expectLater(
      api.login(email: 'person@example.com', password: 'password'),
      throwsA(isA<ApiException>()),
    );
  });

  test('login reports non-JSON responses as API errors', () async {
    final api = ApiService(
      client: MockClient((_) async => http.Response('<html>error</html>', 502)),
    );

    await expectLater(
      api.login(email: 'person@example.com', password: 'password'),
      throwsA(isA<ApiException>()),
    );
  });

  test('password reset request posts the email to the reset endpoint', () async {
    late http.Request request;
    final api = ApiService(
      client: MockClient((sentRequest) async {
        request = sentRequest;
        return http.Response('{"message":"Check your email."}', 200);
      }),
    );

    await api.requestPasswordReset(email: 'person@example.com');

    expect(request.url.path, endsWith('/api/auth/forgot-password'));
    expect(jsonDecode(request.body), {'email': 'person@example.com'});
  });

  test('password reset submits the code and matching password fields',
      () async {
    late http.Request request;
    final api = ApiService(
      client: MockClient((sentRequest) async {
        request = sentRequest;
        return http.Response('{"message":"Password reset."}', 200);
      }),
    );

    await api.resetPassword(
      email: 'person@example.com',
      code: '12345678',
      password: 'new-password',
      confirmPassword: 'new-password',
    );

    expect(request.url.path, endsWith('/api/auth/reset-password'));
    expect(jsonDecode(request.body), {
      'email': 'person@example.com',
      'code': '12345678',
      'password': 'new-password',
      'confirmPassword': 'new-password',
    });
  });
}
