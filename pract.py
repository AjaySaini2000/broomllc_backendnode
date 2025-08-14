# def arrayIndexvalue(arr, target):
#     left = 0
#     right = len(arr) - 1
    
#     while left <= right:
#         mid = left + (right - left) // 2
#         if arr[mid] == target:
#             return mid
#         elif arr[mid] < target:
#             left = mid + 1
#         else:
#             right = mid - 1
#     return -1

# arr = [1, 2, 3, 4, 5, 6, 7, 8, 9]
# target = 5
# result = arrayIndexvalue(arr, target)
# if result != -1:
#     print(f"Target element {target} found at index {result}.")
# else:
#     print(f"Target element {target} not found in the array.")


# arr = [1, 2, 3, 4, 5]

# def minielement(arr):
#     min_value = arr[0]
#     for i in range(1, len(arr)):
#         if arr[i] < min_value:
#             min_value = arr[i]
#     return min_value


# def secondLargest(arr):
#     if len(arr) < 2:
#         return None
    
#     largest = second_largest = arr[0]
    
#     for element in arr[1:]:
#         if element > largest:
#             second_largest = largest
#             largest = element
#         elif element > second_largest and element != largest:
#             second_largest = element
    
#     if second_largest == largest:
#         return None
#     return second_largest

# arr = [1, 2, 3, 4, 5]
# result = secondLargest(arr)
# if result is not None:
#     print(f"The second largest element in the array is: {result}")
# else:
#     print("There's no second largest element.")


# def smallest_diff_pair(arr):
#     if len(arr) < 2:
#         return None
    
#     arr.sort()

#     difference = float('inf')
    
#     for i in range(len(arr)-1):
#         diff = abs(arr[i] - arr[i+1])
#         if diff < difference:
#             difference = diff
#             pair = (arr[i], arr[i+1])

#     return pair

# arr = [1, 5, 3, 19, 18, 25]
# result = smallest_diff_pair(arr)
# print(result)


# def is_palindrome(s):
#     s = s.lower()  # Assign the result back to s
#     return s == s[::-1]  # Directly return the comparison result

# s = "radar"
# result = is_palindrome(s)
# print(result)


# # extra
# def is_palindrome(s):
#     s = ''.join(c for c in s if c.isalnum()).lower()
#     return s == s[::-1]

# def count_vowels(s):
#     # Your code here
#     count = 0
#     s = s.lower()
#     vowels = "aeiou"
    
#     for char in s:
#         if char in vowels:
#             count += 1
#     return count

# s = "hello world"
# result = count_vowels(s)
# print(result)


# def sum_even_numbers(numbers):
#     total = 0
    
#     for i in range(len(numbers)):
#         if numbers[i] % 2 == 0:
#             total += numbers[i]
#             print("numbers[i]",numbers[i])
            
#     return total

# numbers = [1, 2, 3, 4, 5, 6]
# result = sum_even_numbers(numbers)
# print(result)

# def remove_vowels(s):
#     s = s.lower()
#     vowels = "aeiou"
#     result = ""
    
#     for char in s:
#         if char not in vowels:
#             result += char
            
#     return result

# s = "hello world"
# result = remove_vowels(s)
# print(result)

# def find_largest_number(numbers):
#     largest = numbers[0]
    
#     for i in numbers:
#         if i > largest:
#             largest = i
#     return largest
    

# numbers = [4, 2, 9, 6, 5, 1]
# result = find_largest_number(numbers)
# print(result)


# def reverse_words(s):
#     # Your code here
#     words = s.split()
#     print('split words',words)
    
#     reverse = words[::-1]
    
#     return ' '.join(reverse)

# s = "Hello World this is Python"
# result = reverse_words(s)
# print(result)

# def repeat_chars(s):
#     s = s.lower()
    
#     result = ""
    
#     for char in s:
        
#         result += char * 2
            
#     return result
        

# s = "hello"
# result = repeat_chars(s)
# print(result) 

# def array_reverse(arr):
#     left = 0
#     right = len(arr)-1
    
#     while left < right:
#         arr[left], arr[right] = arr[right], arr[left]
        
#         left += 1
#         right -= 1
#     return arr

# or we can reverse by simply slicing the array like :- return arr[::1]


# arr = [1,2,3,4,5]

# result = array_reverse(arr)
# print(result)

# def rotate_array(arr, k):
#     k = k % len(arr)  # handle cases where k is greater than len(arr)
#     return arr[-k:] + arr[:-k]

# arr = [1, 2, 3, 4, 5]
# k = 2
# result = rotate_array(arr, k)
# print(result)  # [4, 5, 1, 2, 3]


# for i in range(5):  # Outer loop
#     for j in range(3):  # Inner loop
#         print(f"i: {i}, j: {j}")


# Write a program to print a rectangle of asterisks (*) with a width of 5 and a height of 3.

# width =5
# height = 3

# for i in range(height):
#     for j in range(width):
#         print("*",end="")
#     print()

# only hollow rectangle
# width =5
# height = 3

# for i in range(height):
#     for j in range(width):
#         if i == 0 or i == height -1:
#             print("*",end="")
#         elif j == 0 or j == width -1:
#             print("*",end="")
#         else:
#             print(".",end="")
#     print()

# sun of arrays
# def find_sum_arr(arr):
#     total = 0
    
#     for i in range(len(arr)):
#         total += arr[i]
#     return total

# arr = [1,2,3,4,5]
# result = find_sum_arr(arr)
# print(result)

# Find the average of all elements in an arra

# def avg_arr(arr):
#     average = 0
#     total = 0
    
#     for i in range(len(arr)):
#         total += arr[i]
#     average = total / len(arr)
#     return average

# arr = [1,2,3,4,5]
# result = avg_arr(arr)
# print(result)

# finding the index of an element in array

# def indexOfELe(arr, k):
#     for i,element in enumerate(arr):
#         if element == k:
#             return i

# result = indexOfELe([1,2,3,4,5], 3)
# print(result)


# check if array is sorted in ascending order

# def is_sorted_in_asc(arr):
#     for i in range(len(arr)-1):
#         if arr[i] > arr[i+1]:
#             return False
#     return True

# arr = [5,3,4,2,3]
# result = is_sorted_in_asc(arr)
# print(result)


# def second_largest(arr):
#     if len(arr) < 2:
#         return None
#     arr = list(set(arr))  # remove duplicates
#     arr.sort()
#     if len(arr) < 2:
#         return None
#     return arr[-2]

# arr = [1, 2, 3, 4, 5]
# result = second_largest(arr)
# print(result)  # Output: 4

# Find the first duplicate in an array.

# def duplicate(arr):
#     dup = 0
# #    on^2 approach since using nested loops  
#     # for i in range(len(arr)):
#     #     for j in range(i+1, len(arr)):
#     #         if arr[i] == arr[j]:
#     #             dup = arr[i]
#     #             return dup
#     # return None
# #   using set   
#     # seen = set()
#     # for num in arr:
#     #     if num in seen:
#     #         return num
#     #     seen.add(num)

# arr = [2,1,3,5,1,2]
# result = duplicate(arr)
# print(result)


# Find the maximum sum of a contiguous subarray within an array.

# Given an array of integers from 1 to n, find the missing number.
# def missing_no(arr):
#     for i in range(len(arr)):
#         if i+1 not in arr:
#             return i+1
#     return None

# arr = input("Enter the array of numbers separated by space: ")

# arr = list(map(int, arr.split()))

# result = missing_no(arr)
# print(result)


# # using set for optimised version

# def missing_no(arr):
#     n = len(arr)+1
#     total = n(n+1)//2
#     arr_sum = sum(arr)
    
#     return total-arr_sum

# arr = [1,2,3,4,5,6,8]

# result = missing_no(arr)
# print(result)

# Given two arrays, find the elements that are common to both arrays.

# def common_ele(arr1, arr2):
#     common = []
    
#     for i in arr1:
#         if i in arr2:
#             common.append(i)
#     return common

# arr1 = [1,2,3,4,5]
# arr2 = [2,4,5,7,8]

# result = common_ele(arr1, arr2)
# print(result)

# # extra
# def common_ele(arr1, arr2):
#     return list(set(arr1) & set(arr2))

# arr1 = [1, 2, 3, 4, 5]
# arr2 = [2, 4, 5, 7, 8]

# result = common_ele(arr1, arr2)
# print(result)


# Given an array of integers, find the maximum product of two numbers in the array.
# def max_product(arr):
#     if len(arr)<2:
#         return None
    
#     arr.sort()
    
#     return arr[-1] * arr[-2]

# arr = [1,2,3,4,5]

# result = max_product(arr)
# print(result)
# def print_right_angle_triangle(n):
#     for i in range(1, n + 1):
#         print('* ' * i)
    
# print_right_angle_triangle(5)


# def print_mirror_right_angle_triangle(n):
#     for i in range(1, n + 1):
#         print(' ' * (n - i) + '* ' * i)

# # Example usage:
# n = 5
# print_mirror_right_angle_triangle(n)