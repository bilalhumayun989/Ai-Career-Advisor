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
}
